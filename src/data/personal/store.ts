import type { Transaction } from '@powersync/react-native';
import { randomUUID } from 'expo-crypto';

import { DEFAULT_CATEGORIES } from '@/constants/default-categories';
import { powersync } from '@/powersync/database';
import { toBudgetPeriod } from '@/utils/budget';
import { addMonths } from '@/utils/date';
import { describeExpense, merchantKey, toKnownMerchants } from '@/utils/merchant';
import { nextDueDate, type Repeat } from '@/utils/repeat-dates';

import {
  FOREIGN_KEY_VIOLATION,
  NOT_FOUND,
  UNIQUE_VIOLATION,
  type Budget,
  type Category,
  type Done,
  type Expense,
  type ExpenseFields,
  type PersonalStore,
  type PlannedFields,
  type PlannedPayment,
  type Result,
  type StoreError,
} from './types';

/*
 * Personal data, read and written on the phone through PowerSync for everyone. A guest's rows live
 * in the `local_` tables and never leave the phone. A signed-in user's rows live in the synced
 * tables: each change is saved on the phone at once and uploaded to Supabase when online.
 *
 * The phone's tables have no database rules, so the store checks the ones Supabase enforces
 * (unique category names, one budget per category and month, no deleting a category that has
 * expenses) before writing.
 */

export type Tables = { expenses: string; categories: string; budgets: string; planned: string };
export const SYNCED_TABLES: Tables = {
  expenses: 'expenses',
  categories: 'categories',
  budgets: 'budgets',
  planned: 'planned_payments',
};
export const GUEST_TABLES: Tables = {
  expenses: 'local_expenses',
  categories: 'local_categories',
  budgets: 'local_budgets',
  planned: 'local_planned_payments',
};
/** Every table personal screens read, for reloading when any of them changes. */
export const PERSONAL_TABLES = [...Object.values(SYNCED_TABLES), ...Object.values(GUEST_TABLES)];

/** How many expenses to look through for different ones to repeat. */
const RECENT_SEARCHED = 100;

/** Amounts are text with two decimals, as Postgres sends them. */
export const toAmount = (amount: number) => amount.toFixed(2);
export const now = () => new Date().toISOString();

/** A rule the store checks itself, reported like Postgres would. */
class Refused extends Error {
  constructor(readonly error: StoreError) {
    super(error.message);
  }
}

const notFound = (what: string) =>
  new Refused({ message: `This ${what} no longer exists.`, code: NOT_FOUND });

async function attempt<T>(run: () => Promise<T>): Promise<Result<T>> {
  try {
    return { data: await run(), error: null };
  } catch (error) {
    if (error instanceof Refused) return { data: null, error: error.error };
    return { data: null, error: { message: String((error as Error)?.message ?? error), code: '' } };
  }
}

async function attemptDone(run: () => Promise<unknown>): Promise<Done> {
  return { error: (await attempt(run)).error };
}

let seeding: Promise<void> | null = null;

/** Adds the default categories the first time a guest uses the app. */
function ensureGuestSeeded() {
  seeding ??= powersync
    .writeTransaction(async (tx) => {
      if (await tx.getOptional("SELECT id FROM local_meta WHERE id = 'seeded'")) return;
      const createdAt = now();
      for (const { name, icon, color } of DEFAULT_CATEGORIES) {
        await tx.execute(
          `INSERT INTO local_categories (id, name, icon, color, is_default, sort_order, created_at)
           VALUES (?, ?, ?, ?, 1, 0, ?)`,
          [randomUUID(), name, icon, color, createdAt],
        );
      }
      await tx.execute("INSERT INTO local_meta (id, value) VALUES ('seeded', ?)", [createdAt]);
    })
    .catch((error) => {
      // Try again next time rather than failing forever.
      seeding = null;
      throw error;
    });
  return seeding;
}

/** Forgets that the defaults were added, after the guest tables were emptied. */
export function resetGuestSeeding() {
  seeding = null;
}

type ExpenseRow = {
  id: string;
  amount: string;
  title: string | null;
  merchant: string | null;
  expense_date: string;
  category_id: string;
  category_name: string;
  category_icon: string;
  category_color: string;
};

const toExpense = (row: ExpenseRow): Expense => ({
  id: row.id,
  amount: Number(row.amount),
  title: row.title,
  merchant: row.merchant,
  expense_date: row.expense_date,
  category: {
    id: row.category_id,
    name: row.category_name,
    icon: row.category_icon,
    color: row.category_color,
  },
});

type PlannedRow = Omit<PlannedPayment, 'amount' | 'category' | 'repeat'> & {
  amount: string;
  repeat: string;
  category_id: string | null;
  category_name: string;
  category_icon: string;
  category_color: string;
};

const toPlannedPayment = ({
  amount,
  repeat,
  category_id,
  category_name,
  category_icon,
  category_color,
  ...row
}: PlannedRow): PlannedPayment => ({
  ...row,
  amount: Number(amount),
  repeat: repeat as Repeat,
  category: category_id
    ? { id: category_id, name: category_name, icon: category_icon, color: category_color }
    : null,
});

/** Matches `text` anywhere, ignoring case and treating %, _ and backslash literally. */
const likePattern = (text: string) => `%${text.replace(/[\\%_]/g, '\\$&')}%`;

/** The guest's data when `userId` is null, otherwise the signed-in user's. */
export function createPersonalStore(userId: string | null): PersonalStore {
  const t = userId ? SYNCED_TABLES : GUEST_TABLES;
  const ready = () => (userId ? Promise.resolve() : ensureGuestSeeded());

  const read = async <T>(run: () => Promise<T>) => attempt(async () => (await ready(), run()));
  const write = (run: (tx: Transaction) => Promise<unknown>) =>
    attemptDone(async () => {
      await ready();
      await powersync.writeTransaction(run);
    });

  const EXPENSE_SELECT = `
    SELECT e.id, e.amount, e.title, e.merchant, e.expense_date,
      c.id AS category_id, c.name AS category_name, c.icon AS category_icon,
      c.color AS category_color
    FROM ${t.expenses} e JOIN ${t.categories} c ON c.id = e.category_id`;

  const PLANNED_SELECT = `
    SELECT p.id, p.amount, p.title, p.merchant, p.group_id, p.group_category_id, p.repeat,
      p.start_date, p.next_date, p.end_date, c.id AS category_id, c.name AS category_name,
      c.icon AS category_icon, c.color AS category_color
    FROM ${t.planned} p LEFT JOIN ${t.categories} c ON c.id = p.category_id`;

  function insertExpense(tx: Transaction, id: string, fields: ExpenseFields) {
    const { amount, category_id, title, merchant, expense_date } = fields;
    return tx.execute(
      `INSERT INTO ${t.expenses}
         (id, user_id, category_id, amount, title, merchant, expense_date, is_split,
          created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [id, userId, category_id, toAmount(amount), title, merchant, expense_date, now(), now()],
    );
  }

  function insertPlanned(
    tx: Transaction,
    payment: Omit<PlannedFields, 'due_date'> &
      Pick<PlannedPayment, 'id' | 'start_date' | 'next_date'>,
  ) {
    return tx.execute(
      `INSERT INTO ${t.planned}
         (id, user_id, amount, title, merchant, category_id, group_id, group_category_id,
          repeat, start_date, next_date, end_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payment.id,
        userId,
        toAmount(payment.amount),
        payment.title,
        payment.merchant,
        payment.category_id,
        payment.group_id,
        payment.group_category_id,
        payment.repeat,
        payment.start_date,
        payment.next_date,
        payment.end_date,
        now(),
        now(),
      ],
    );
  }

  /** Moves a payment on from `dueDate`. Gives `false` if that was already done. */
  async function moveOn(tx: Transaction, id: string, dueDate: string) {
    const row = await tx.getOptional<PlannedRow>(`${PLANNED_SELECT} WHERE p.id = ?`, [id]);
    if (!row || row.next_date !== dueDate) return false;
    const next = nextDueDate(toPlannedPayment(row), dueDate);
    if (next) {
      await tx.execute(`UPDATE ${t.planned} SET next_date = ?, updated_at = ? WHERE id = ?`, [
        next,
        now(),
        id,
      ]);
    } else {
      await tx.execute(`DELETE FROM ${t.planned} WHERE id = ?`, [id]);
    }
    return true;
  }

  async function assertNameFree(tx: Transaction, name: string, exceptId: string | null) {
    const clash = await tx.getOptional(
      `SELECT id FROM ${t.categories} WHERE name = ? AND id IS NOT ?`,
      [name, exceptId],
    );
    if (clash) {
      throw new Refused({
        message: 'You already have a category with this name.',
        code: UNIQUE_VIOLATION,
      });
    }
  }

  return {
    key: `personal:${userId ?? 'guest'}`,

    listCategories: () =>
      read(() =>
        powersync.getAll<Category>(
          // New accounts start with every category at 0, so ties fall back to the name.
          `SELECT id, name, icon, color FROM ${t.categories} ORDER BY sort_order, name`,
        ),
      ),

    usedCategories: (from) =>
      read(async () => {
        const rows = await powersync.getAll<{ category_id: string }>(
          `SELECT category_id FROM ${t.expenses} WHERE expense_date >= ?`,
          [from],
        );
        return rows.map(({ category_id }) => category_id);
      }),

    getCategory: (id) =>
      read(() =>
        powersync.getOptional<Category>(
          `SELECT id, name, icon, color FROM ${t.categories} WHERE id = ?`,
          [id],
        ),
      ),

    addCategory: ({ name, icon, color }) =>
      write(async (tx) => {
        await assertNameFree(tx, name, null);
        const { count } = await tx.get<{ count: number }>(
          `SELECT count(*) AS count FROM ${t.categories}`,
        );
        await tx.execute(
          `INSERT INTO ${t.categories} (id, user_id, name, icon, color, is_default, sort_order, created_at)
           VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
          [randomUUID(), userId, name, icon, color, count, now()],
        );
      }),

    updateCategory: (id, { name, icon, color }) =>
      write(async (tx) => {
        if (!(await tx.getOptional(`SELECT id FROM ${t.categories} WHERE id = ?`, [id]))) {
          throw notFound('category');
        }
        await assertNameFree(tx, name, id);
        await tx.execute(`UPDATE ${t.categories} SET name = ?, icon = ?, color = ? WHERE id = ?`, [
          name,
          icon,
          color,
          id,
        ]);
      }),

    saveCategoryOrder: (categories) =>
      write(async (tx) => {
        for (const [index, { id }] of categories.entries()) {
          // Only changed rows, so that a reorder uploads as little as possible.
          await tx.execute(
            `UPDATE ${t.categories} SET sort_order = ? WHERE id = ? AND sort_order IS NOT ?`,
            [index, id, index],
          );
        }
      }),

    countExpenses: (categoryId) =>
      read(async () => {
        const { count } = await powersync.get<{ count: number }>(
          `SELECT count(*) AS count FROM ${t.expenses} WHERE category_id = ?`,
          [categoryId],
        );
        return count;
      }),

    moveExpenses: (fromCategoryId, toCategoryId) =>
      write(async (tx) => {
        for (const table of [t.expenses, t.planned]) {
          await tx.execute(
            `UPDATE ${table} SET category_id = ?, updated_at = ? WHERE category_id = ?`,
            [toCategoryId, now(), fromCategoryId],
          );
        }
      }),

    deleteCategory: (id) =>
      write(async (tx) => {
        const { count } = await tx.get<{ count: number }>(
          `SELECT count(*) AS count FROM ${t.expenses} WHERE category_id = ?`,
          [id],
        );
        if (count > 0) {
          throw new Refused({
            message: 'This category still has expenses.',
            code: FOREIGN_KEY_VIOLATION,
          });
        }
        await tx.execute(`DELETE FROM ${t.budgets} WHERE category_id = ?`, [id]);
        await tx.execute(
          `UPDATE ${t.planned} SET category_id = NULL, updated_at = ? WHERE category_id = ?`,
          [now(), id],
        );
        await tx.execute(`DELETE FROM ${t.categories} WHERE id = ?`, [id]);
      }),

    monthExpenses: (month) =>
      read(async () => {
        const rows = await powersync.getAll<ExpenseRow>(
          `${EXPENSE_SELECT} WHERE e.expense_date >= ? AND e.expense_date < ?
           ORDER BY e.expense_date DESC, e.created_at DESC`,
          [month, addMonths(month, 1)],
        );
        return rows.map(toExpense);
      }),

    async searchExpenses(filters, start, size) {
      const conditions: string[] = [];
      const params: (string | number)[] = [];
      if (filters.text) {
        const ids = filters.textCategoryIds;
        conditions.push(
          `(e.title LIKE ? ESCAPE '\\' OR e.merchant LIKE ? ESCAPE '\\'${ids.length ? ` OR e.category_id IN (${ids.map(() => '?').join(', ')})` : ''})`,
        );
        params.push(likePattern(filters.text), likePattern(filters.text), ...ids);
      }
      if (filters.categoryId) {
        conditions.push('e.category_id = ?');
        params.push(filters.categoryId);
      }
      if (filters.from) {
        conditions.push('e.expense_date >= ?');
        params.push(filters.from);
      }
      if (filters.to) {
        conditions.push('e.expense_date <= ?');
        params.push(filters.to);
      }
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

      const result = await read(async () => {
        const rows = await powersync.getAll<ExpenseRow>(
          `${EXPENSE_SELECT} ${where}
           ORDER BY e.expense_date DESC, e.created_at DESC, e.id LIMIT ? OFFSET ?`,
          [...params, size, start],
        );
        // Added up in paise, so that rounding can't creep in.
        const { count, paise } = await powersync.get<{ count: number; paise: number }>(
          `SELECT count(*) AS count, coalesce(sum(round(e.amount * 100)), 0) AS paise
           FROM ${t.expenses} e ${where}`,
          params,
        );
        return { expenses: rows.map(toExpense), count, total: paise / 100 };
      });
      return result.error
        ? result
        : {
            data: result.data.expenses,
            count: result.data.count,
            total: result.data.total,
            error: null,
          };
    },

    spending: (from, to) =>
      read(async () => {
        const rows = await powersync.getAll<ExpenseRow>(
          `${EXPENSE_SELECT} WHERE e.expense_date >= ? AND e.expense_date < ?
           ORDER BY e.expense_date, e.id`,
          [from, to],
        );
        return rows.map((row) => {
          const { amount, expense_date, merchant, category } = toExpense(row);
          return { amount, expense_date, merchant, category };
        });
      }),

    recentExpenses: (count) =>
      read(async () => {
        const rows = await powersync.getAll<ExpenseRow>(
          `${EXPENSE_SELECT} WHERE trim(coalesce(e.merchant, e.title, '')) <> ''
           ORDER BY e.expense_date DESC, e.created_at DESC LIMIT ?`,
          [RECENT_SEARCHED],
        );
        const latest = new Map<string, Expense>();
        for (const expense of rows.map(toExpense)) {
          const key = `${expense.category.id}:${merchantKey(describeExpense(expense).name)}`;
          if (!latest.has(key)) latest.set(key, expense);
        }
        return [...latest.values()].slice(0, count);
      }),

    knownMerchants: () =>
      read(async () => {
        // With max(), SQLite takes the other columns from the latest expense of each merchant.
        const rows = await powersync.getAll<ExpenseRow>(
          `SELECT *, max(expense_date || created_at) AS latest
           FROM (${EXPENSE_SELECT.replace('SELECT', 'SELECT e.created_at,')})
           WHERE trim(coalesce(merchant, '')) <> ''
           GROUP BY lower(trim(merchant)) ORDER BY latest DESC`,
        );
        return toKnownMerchants(rows.map(toExpense));
      }),

    getExpense: (id) =>
      read(async () => {
        const row = await powersync.getOptional<{
          amount: string;
          category_id: string;
          title: string | null;
          merchant: string | null;
          expense_date: string;
        }>(
          `SELECT amount, category_id, title, merchant, expense_date
           FROM ${t.expenses} WHERE id = ?`,
          [id],
        );
        return row && { ...row, amount: Number(row.amount) };
      }),

    async addExpense(fields) {
      const id = randomUUID();
      const { error } = await write((tx) => insertExpense(tx, id, fields));
      return error ? { data: null, error } : { data: id, error: null };
    },

    updateExpense: (id, { amount, category_id, title, merchant, expense_date }) =>
      write(async (tx) => {
        if (!(await tx.getOptional(`SELECT id FROM ${t.expenses} WHERE id = ?`, [id]))) {
          throw notFound('expense');
        }
        await tx.execute(
          `UPDATE ${t.expenses}
           SET amount = ?, category_id = ?, title = ?, merchant = ?, expense_date = ?, updated_at = ?
           WHERE id = ?`,
          [toAmount(amount), category_id, title, merchant, expense_date, now(), id],
        );
      }),

    deleteExpense: (id) =>
      write((tx) => tx.execute(`DELETE FROM ${t.expenses} WHERE id = ?`, [id])),

    monthBudgets: (month) =>
      read(async () => {
        const { year, month: monthNumber } = toBudgetPeriod(month);
        const rows = await powersync.getAll<{
          id: string;
          category_id: string | null;
          amount: string;
        }>(
          `SELECT id, category_id, amount FROM ${t.budgets}
           WHERE period = 'monthly' AND year = ? AND month = ?`,
          [year, monthNumber],
        );
        return rows.map((row): Budget => ({ ...row, amount: Number(row.amount) }));
      }),

    setBudget: (month, categoryId, amount) =>
      write(async (tx) => {
        const { year, month: monthNumber } = toBudgetPeriod(month);
        const existing = await findBudget(tx, t, categoryId, year, monthNumber);
        if (existing) {
          await tx.execute(`UPDATE ${t.budgets} SET amount = ? WHERE id = ?`, [
            toAmount(amount),
            existing.id,
          ]);
        } else {
          await insertBudget(tx, t, userId, categoryId, year, monthNumber, amount);
        }
      }),

    copyBudgets: (month, budgets) =>
      write(async (tx) => {
        const { year, month: monthNumber } = toBudgetPeriod(month);
        for (const { category_id, amount } of budgets) {
          // Keep any budget already set for this month.
          if (await findBudget(tx, t, category_id, year, monthNumber)) continue;
          await insertBudget(tx, t, userId, category_id, year, monthNumber, amount);
        }
      }),

    deleteBudget: (id) => write((tx) => tx.execute(`DELETE FROM ${t.budgets} WHERE id = ?`, [id])),

    plannedPayments: () =>
      read(async () => {
        const rows = await powersync.getAll<PlannedRow>(
          `${PLANNED_SELECT} ORDER BY p.next_date, p.created_at`,
        );
        return rows.map(toPlannedPayment);
      }),

    getPlannedPayment: (id) =>
      read(async () => {
        const row = await powersync.getOptional<PlannedRow>(`${PLANNED_SELECT} WHERE p.id = ?`, [
          id,
        ]);
        return row && toPlannedPayment(row);
      }),

    addPlannedPayment: (fields) =>
      write((tx) =>
        insertPlanned(tx, {
          ...fields,
          id: randomUUID(),
          start_date: fields.due_date,
          next_date: fields.due_date,
        }),
      ),

    updatePlannedPayment: (id, fields) =>
      write(async (tx) => {
        const row = await tx.getOptional<PlannedRow>(`${PLANNED_SELECT} WHERE p.id = ?`, [id]);
        if (!row) throw notFound('payment');
        // Another date or rhythm starts counting again from there. Otherwise the first date stays,
        // as it may be a 31st that is due on the 28th now.
        const isSameSchedule = row.next_date === fields.due_date && row.repeat === fields.repeat;
        await tx.execute(
          `UPDATE ${t.planned}
           SET amount = ?, title = ?, merchant = ?, category_id = ?, group_id = ?,
             group_category_id = ?, repeat = ?, start_date = ?, next_date = ?, end_date = ?,
             updated_at = ?
           WHERE id = ?`,
          [
            toAmount(fields.amount),
            fields.title,
            fields.merchant,
            fields.category_id,
            fields.group_id,
            fields.group_category_id,
            fields.repeat,
            isSameSchedule ? row.start_date : fields.due_date,
            fields.due_date,
            fields.end_date,
            now(),
            id,
          ],
        );
      }),

    deletePlannedPayment: (id) =>
      write((tx) => tx.execute(`DELETE FROM ${t.planned} WHERE id = ?`, [id])),

    async payPlannedPayment(id, dueDate, fields) {
      const expenseId = randomUUID();
      const { error } = await write(async (tx) => {
        if (!(await moveOn(tx, id, dueDate))) {
          throw new Refused({
            message: 'This payment was already marked as paid or skipped.',
            code: NOT_FOUND,
          });
        }
        await insertExpense(tx, expenseId, fields);
      });
      return error ? { data: null, error } : { data: expenseId, error: null };
    },

    finishDueDate: (id, dueDate) => write((tx) => moveOn(tx, id, dueDate)),

    restoreDueDate: (payment) =>
      write(async (tx) => {
        const { id, next_date, category } = payment;
        if (await tx.getOptional(`SELECT id FROM ${t.planned} WHERE id = ?`, [id])) {
          // Only the date, to keep anything changed since.
          await tx.execute(
            `UPDATE ${t.planned} SET next_date = ?, updated_at = ?
             WHERE id = ? AND next_date > ? AND start_date <= ?`,
            [next_date, now(), id, next_date, next_date],
          );
        } else {
          // Nothing more was due, so it was deleted.
          await insertPlanned(tx, { ...payment, category_id: category?.id ?? null });
        }
      }),
  };
}

/** The monthly budget for a category, or the overall one when `categoryId` is null. */
export function findBudget(
  tx: Transaction,
  t: Tables,
  categoryId: string | null,
  year: number,
  month: number,
) {
  return tx.getOptional<{ id: string }>(
    `SELECT id FROM ${t.budgets}
     WHERE category_id IS ? AND period = 'monthly' AND year = ? AND month = ?`,
    [categoryId, year, month],
  );
}

export function insertBudget(
  tx: Transaction,
  t: Tables,
  userId: string | null,
  categoryId: string | null,
  year: number,
  month: number,
  amount: number,
) {
  return tx.execute(
    `INSERT INTO ${t.budgets} (id, user_id, category_id, amount, period, year, month, created_at)
     VALUES (?, ?, ?, ?, 'monthly', ?, ?, ?)`,
    [randomUUID(), userId, categoryId, toAmount(amount), year, month, now()],
  );
}
