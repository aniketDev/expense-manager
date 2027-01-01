import type { Transaction } from '@powersync/react-native';
import { randomUUID } from 'expo-crypto';

import { DEFAULT_CATEGORIES } from '@/constants/default-categories';
import { powersync } from '@/powersync/database';
import { toBudgetPeriod } from '@/utils/budget';
import { addMonths } from '@/utils/date';
import { describeExpense, merchantKey, toKnownMerchants } from '@/utils/merchant';

import {
  FOREIGN_KEY_VIOLATION,
  NOT_FOUND,
  UNIQUE_VIOLATION,
  type Budget,
  type Category,
  type Done,
  type Expense,
  type PersonalStore,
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

export type Tables = { expenses: string; categories: string; budgets: string };
export const SYNCED_TABLES: Tables = {
  expenses: 'expenses',
  categories: 'categories',
  budgets: 'budgets',
};
export const GUEST_TABLES: Tables = {
  expenses: 'local_expenses',
  categories: 'local_categories',
  budgets: 'local_budgets',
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
      write((tx) =>
        tx.execute(
          `UPDATE ${t.expenses} SET category_id = ?, updated_at = ? WHERE category_id = ?`,
          [toCategoryId, now(), fromCategoryId],
        ),
      ),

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

    async addExpense({ amount, category_id, title, merchant, expense_date }) {
      const id = randomUUID();
      const { error } = await write((tx) =>
        tx.execute(
          `INSERT INTO ${t.expenses}
             (id, user_id, category_id, amount, title, merchant, expense_date, is_split,
              created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
          [id, userId, category_id, toAmount(amount), title, merchant, expense_date, now(), now()],
        ),
      );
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
