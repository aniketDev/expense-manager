import { randomUUID } from 'expo-crypto';
import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { DEFAULT_CATEGORIES } from '@/constants/default-categories';
import { toBudgetPeriod } from '@/utils/budget';
import { addMonths } from '@/utils/date';
import { fromPaise, toPaise } from '@/utils/split';

import {
  FOREIGN_KEY_VIOLATION,
  NOT_FOUND,
  UNIQUE_VIOLATION,
  type Budget,
  type Category,
  type Done,
  type Expense,
  type PersonalStore,
  type StoreError,
} from './types';

/*
 * Guests' data, kept in a SQLite database on the phone and never sent anywhere. Amounts are whole
 * paise, so sums are exact. Budgets have a `scope`, the category's id or "overall", because SQLite
 * treats empty values as all different in a unique rule.
 */
const SCHEMA = [
  // Version 1
  `
  create table categories (
    id text primary key,
    name text not null unique,
    icon text not null,
    color text not null,
    sort_order integer not null default 0,
    created_at text not null
  );
  create table expenses (
    id text primary key,
    category_id text not null references categories (id) on delete restrict,
    amount integer not null check (amount > 0),
    title text,
    expense_date text not null,
    created_at text not null
  );
  create index expenses_date_idx on expenses (expense_date);
  create index expenses_category_idx on expenses (category_id);
  create table budgets (
    id text primary key,
    category_id text references categories (id) on delete cascade,
    scope text not null,
    year integer not null,
    month integer not null,
    amount integer not null check (amount > 0),
    unique (scope, year, month)
  );
  create table meta (key text primary key, value text not null);
  `,
];

let opening: Promise<SQLiteDatabase> | null = null;
let isSeeded = false;

async function open() {
  const db = await openDatabaseAsync('spendnest.db');
  await db.execAsync('pragma journal_mode = wal; pragma foreign_keys = on;');
  const row = await db.getFirstAsync<{ user_version: number }>('pragma user_version');
  const version = row?.user_version ?? 0;
  for (let next = version; next < SCHEMA.length; next++) {
    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.execAsync(SCHEMA[next]);
      await txn.execAsync(`pragma user_version = ${next + 1}`);
    });
  }
  return db;
}

/** The database, with the default categories added the first time it is used. */
async function database() {
  opening ??= open().catch((error) => {
    // Try again next time rather than failing forever.
    opening = null;
    throw error;
  });
  const db = await opening;
  if (!isSeeded) {
    await db.withExclusiveTransactionAsync(async (txn) => {
      if (await txn.getFirstAsync(`select 1 from meta where key = 'seeded'`)) return;
      const now = new Date().toISOString();
      for (const { name, icon, color } of DEFAULT_CATEGORIES) {
        await txn.runAsync(
          'insert or ignore into categories (id, name, icon, color, sort_order, created_at) values (?, ?, ?, ?, 0, ?)',
          randomUUID(),
          name,
          icon,
          color,
          now,
        );
      }
      await txn.runAsync(`insert into meta (key, value) values ('seeded', ?)`, now);
    });
    isSeeded = true;
  }
  return db;
}

function toError(error: unknown): StoreError {
  const message = error instanceof Error ? error.message : String(error);
  if (/UNIQUE constraint failed/i.test(message)) return { message, code: UNIQUE_VIOLATION };
  if (/FOREIGN KEY constraint failed/i.test(message)) {
    return { message, code: FOREIGN_KEY_VIOLATION };
  }
  return { message, code: '' };
}

/** Runs a query, turning a thrown error into a result. */
async function attempt<T>(run: (db: SQLiteDatabase) => Promise<T>) {
  try {
    return { data: await run(await database()), error: null } as const;
  } catch (error) {
    return { data: null, error: toError(error) } as const;
  }
}

async function attemptDone(run: (db: SQLiteDatabase) => Promise<unknown>): Promise<Done> {
  return { error: (await attempt(run)).error };
}

const notFound = (what: string): StoreError => ({
  message: `This ${what} no longer exists.`,
  code: NOT_FOUND,
});

type ExpenseRow = {
  id: string;
  amount: number;
  title: string | null;
  expense_date: string;
  category_id: string;
  category_name: string;
  category_icon: string;
  category_color: string;
};

const EXPENSE_SELECT = `
  select e.id, e.amount, e.title, e.expense_date,
    c.id as category_id, c.name as category_name, c.icon as category_icon,
    c.color as category_color
  from expenses e join categories c on c.id = e.category_id`;

const toExpense = (row: ExpenseRow): Expense => ({
  id: row.id,
  amount: fromPaise(row.amount),
  title: row.title,
  expense_date: row.expense_date,
  category: {
    id: row.category_id,
    name: row.category_name,
    icon: row.category_icon,
    color: row.category_color,
  },
});

/** Matches `text` anywhere, treating %, _ and backslash literally. */
const likePattern = (text: string) => `%${text.replace(/[\\%_]/g, '\\$&')}%`;

export const localStore: PersonalStore = {
  key: 'local',

  listCategories: () =>
    attempt((db) =>
      db.getAllAsync<Category>(
        'select id, name, icon, color from categories order by sort_order, name',
      ),
    ),

  getCategory: (id) =>
    attempt((db) =>
      db.getFirstAsync<Category>('select id, name, icon, color from categories where id = ?', id),
    ),

  addCategory: ({ name, icon, color }) =>
    attemptDone((db) =>
      db.runAsync(
        `insert into categories (id, name, icon, color, sort_order, created_at)
         values (?, ?, ?, ?, (select count(*) from categories), ?)`,
        randomUUID(),
        name,
        icon,
        color,
        new Date().toISOString(),
      ),
    ),

  async updateCategory(id, { name, icon, color }) {
    const result = await attempt((db) =>
      db.runAsync(
        'update categories set name = ?, icon = ?, color = ? where id = ?',
        name,
        icon,
        color,
        id,
      ),
    );
    if (result.error) return { error: result.error };
    return { error: result.data.changes === 0 ? notFound('category') : null };
  },

  saveCategoryOrder: (categories) =>
    attemptDone((db) =>
      db.withExclusiveTransactionAsync(async (txn) => {
        for (const [index, { id }] of categories.entries()) {
          await txn.runAsync('update categories set sort_order = ? where id = ?', index, id);
        }
      }),
    ),

  countExpenses: (categoryId) =>
    attempt(async (db) => {
      const row = await db.getFirstAsync<{ count: number }>(
        'select count(*) as count from expenses where category_id = ?',
        categoryId,
      );
      return row?.count ?? 0;
    }),

  moveExpenses: (fromCategoryId, toCategoryId) =>
    attemptDone((db) =>
      db.runAsync(
        'update expenses set category_id = ? where category_id = ?',
        toCategoryId,
        fromCategoryId,
      ),
    ),

  deleteCategory: (id) =>
    attemptDone((db) => db.runAsync('delete from categories where id = ?', id)),

  monthExpenses: (month) =>
    attempt(async (db) => {
      const rows = await db.getAllAsync<ExpenseRow>(
        `${EXPENSE_SELECT} where e.expense_date >= ? and e.expense_date < ?
         order by e.expense_date desc, e.created_at desc`,
        month,
        addMonths(month, 1),
      );
      return rows.map(toExpense);
    }),

  async searchExpenses(filters, start, size) {
    const conditions: string[] = [];
    const params: string[] = [];
    if (filters.text) {
      const ids = filters.textCategoryIds;
      conditions.push(
        `(e.title like ? escape '\\'${ids.length ? ` or e.category_id in (${ids.map(() => '?').join(', ')})` : ''})`,
      );
      params.push(likePattern(filters.text), ...ids);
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
    const where = conditions.length ? `where ${conditions.join(' and ')}` : '';

    const result = await attempt(async (db) => {
      const rows = await db.getAllAsync<ExpenseRow>(
        `${EXPENSE_SELECT} ${where}
         order by e.expense_date desc, e.created_at desc, e.id limit ? offset ?`,
        ...params,
        size,
        start,
      );
      const total = await db.getFirstAsync<{ count: number }>(
        `select count(*) as count from expenses e ${where}`,
        ...params,
      );
      return { expenses: rows.map(toExpense), count: total?.count ?? 0 };
    });
    return result.error
      ? result
      : { data: result.data.expenses, count: result.data.count, error: null };
  },

  spending: (from, to) =>
    attempt(async (db) => {
      const rows = await db.getAllAsync<ExpenseRow>(
        `${EXPENSE_SELECT} where e.expense_date >= ? and e.expense_date < ?
         order by e.expense_date, e.id`,
        from,
        to,
      );
      return rows.map(({ amount, expense_date, ...row }) => {
        const { category } = toExpense({ amount, expense_date, ...row });
        return { amount: fromPaise(amount), expense_date, category };
      });
    }),

  getExpense: (id) =>
    attempt(async (db) => {
      const row = await db.getFirstAsync<{
        amount: number;
        category_id: string;
        title: string | null;
        expense_date: string;
      }>('select amount, category_id, title, expense_date from expenses where id = ?', id);
      return row && { ...row, amount: fromPaise(row.amount) };
    }),

  addExpense: ({ amount, category_id, title, expense_date }) =>
    attemptDone((db) =>
      db.runAsync(
        `insert into expenses (id, category_id, amount, title, expense_date, created_at)
         values (?, ?, ?, ?, ?, ?)`,
        randomUUID(),
        category_id,
        toPaise(amount),
        title,
        expense_date,
        new Date().toISOString(),
      ),
    ),

  async updateExpense(id, { amount, category_id, title, expense_date }) {
    const result = await attempt((db) =>
      db.runAsync(
        'update expenses set amount = ?, category_id = ?, title = ?, expense_date = ? where id = ?',
        toPaise(amount),
        category_id,
        title,
        expense_date,
        id,
      ),
    );
    if (result.error) return { error: result.error };
    return { error: result.data.changes === 0 ? notFound('expense') : null };
  },

  deleteExpense: (id) => attemptDone((db) => db.runAsync('delete from expenses where id = ?', id)),

  monthBudgets: (month) =>
    attempt(async (db) => {
      const { year, month: monthNumber } = toBudgetPeriod(month);
      const rows = await db.getAllAsync<Budget>(
        'select id, category_id, amount from budgets where year = ? and month = ?',
        year,
        monthNumber,
      );
      return rows.map((row) => ({ ...row, amount: fromPaise(row.amount) }));
    }),

  setBudget: (month, categoryId, amount) =>
    attemptDone((db) => {
      const { year, month: monthNumber } = toBudgetPeriod(month);
      return db.runAsync(
        `insert into budgets (id, category_id, scope, year, month, amount) values (?, ?, ?, ?, ?, ?)
         on conflict (scope, year, month) do update set amount = excluded.amount`,
        randomUUID(),
        categoryId,
        categoryId ?? 'overall',
        year,
        monthNumber,
        toPaise(amount),
      );
    }),

  copyBudgets: (month, budgets) =>
    attemptDone((db) =>
      db.withExclusiveTransactionAsync(async (txn) => {
        const { year, month: monthNumber } = toBudgetPeriod(month);
        for (const { category_id, amount } of budgets) {
          // Keep any budget already set for this month.
          await txn.runAsync(
            `insert or ignore into budgets (id, category_id, scope, year, month, amount)
             values (?, ?, ?, ?, ?, ?)`,
            randomUUID(),
            category_id,
            category_id ?? 'overall',
            year,
            monthNumber,
            toPaise(amount),
          );
        }
      }),
    ),

  deleteBudget: (id) => attemptDone((db) => db.runAsync('delete from budgets where id = ?', id)),
};

/** Everything a guest recorded, for moving into their account when they sign in. */
export type GuestData = {
  categories: (Category & { sort_order: number })[];
  expenses: {
    id: string;
    category_id: string;
    amount: number;
    title: string | null;
    expense_date: string;
    created_at: string;
  }[];
  budgets: { category_id: string | null; year: number; month: number; amount: number }[];
};

/**
 * The guest's data, or null when there is nothing worth moving: no expenses, no budgets and only
 * the default categories.
 */
export async function readGuestData(): Promise<GuestData | null> {
  const db = await database();
  const expenses = await db.getAllAsync<GuestData['expenses'][number]>(
    'select id, category_id, amount, title, expense_date, created_at from expenses',
  );
  const budgets = await db.getAllAsync<GuestData['budgets'][number]>(
    'select category_id, year, month, amount from budgets',
  );
  const categories = await db.getAllAsync<GuestData['categories'][number]>(
    'select id, name, icon, color, sort_order from categories order by sort_order, name',
  );
  const defaults = new Set(DEFAULT_CATEGORIES.map(({ name }) => name));
  const hasOwnCategories = categories.some(({ name }) => !defaults.has(name));
  if (!expenses.length && !budgets.length && !hasOwnCategories) return null;

  return {
    categories,
    expenses: expenses.map((row) => ({ ...row, amount: fromPaise(row.amount) })),
    budgets: budgets.map((row) => ({ ...row, amount: fromPaise(row.amount) })),
  };
}

/** Empties the guest's data. The default categories come back the next time it is used. */
export async function clearGuestData() {
  const db = await database();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.execAsync(
      'delete from budgets; delete from expenses; delete from categories; delete from meta;',
    );
  });
  isSeeded = false;
}
