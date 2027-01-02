import type { Transaction } from '@powersync/react-native';

import { powersync } from '@/powersync/database';

import {
  findBudget,
  GUEST_TABLES,
  insertBudget,
  resetGuestSeeding,
  SYNCED_TABLES,
  now,
} from './store';

type GuestCategory = { id: string; name: string; icon: string; color: string; is_default: number };
type GuestExpense = {
  id: string;
  category_id: string;
  amount: string;
  title: string | null;
  merchant: string | null;
  expense_date: string;
  created_at: string;
};
type GuestPlanned = {
  id: string;
  category_id: string | null;
  amount: string;
  title: string | null;
  merchant: string | null;
  repeat: string;
  start_date: string;
  next_date: string;
  end_date: string | null;
  created_at: string;
};
type GuestBudget = { category_id: string | null; year: number; month: number; amount: string };

/**
 * What the guest recorded that is worth moving into an account: expenses, budgets, planned
 * payments, or categories of their own. `null` when there is nothing; the default categories alone don't count.
 */
export async function getGuestData() {
  const row = await powersync.get<{ expenses: number; others: number }>(
    `SELECT (SELECT COUNT(*) FROM local_expenses) AS expenses,
       (SELECT COUNT(*) FROM local_budgets)
         + (SELECT COUNT(*) FROM local_planned_payments)
         + (SELECT COUNT(*) FROM local_categories WHERE is_default = 0) AS others`,
  );
  return row.expenses + row.others > 0 ? { expenses: row.expenses } : null;
}

/** Whether the signed-in account has expenses. Needs the account's rows on the phone first. */
export async function accountHasExpenses() {
  return (await powersync.getOptional('SELECT 1 FROM expenses LIMIT 1')) != null;
}

async function clearGuestTables(tx: Transaction) {
  for (const table of [...Object.values(GUEST_TABLES), 'local_meta']) {
    await tx.execute(`DELETE FROM ${table}`);
  }
}

/** Empties the guest's tables. The default categories come back the next time they are used. */
export async function clearGuestData() {
  await powersync.writeTransaction(clearGuestTables);
  resetGuestSeeding();
}

/**
 * Moves what a guest recorded on this phone into the account they signed in to, in one step on the
 * phone, and empties the guest's copy; the moved rows then upload like any other change.
 * Categories are matched by name, ignoring case, and the account's own budgets win over the
 * guest's. Needs the account's rows on the phone first, to match against.
 *
 * @returns How many expenses were moved.
 */
export async function moveGuestData(userId: string) {
  const count = await powersync.writeTransaction(async (tx) => {
    const g = GUEST_TABLES;
    const s = SYNCED_TABLES;
    const categories = await tx.getAll<GuestCategory>(
      `SELECT id, name, icon, color, is_default FROM ${g.categories} ORDER BY sort_order, name`,
    );
    const expenses = await tx.getAll<GuestExpense>(
      `SELECT id, category_id, amount, title, merchant, expense_date, created_at FROM ${g.expenses}`,
    );
    const budgets = await tx.getAll<GuestBudget>(
      `SELECT category_id, year, month, amount FROM ${g.budgets}`,
    );

    const planned = await tx.getAll<GuestPlanned>(
      `SELECT id, category_id, amount, title, merchant, repeat, start_date, next_date, end_date,
         created_at
       FROM ${g.planned}`,
    );

    const existing = await tx.getAll<{ id: string; name: string }>(
      `SELECT id, name FROM ${s.categories}`,
    );
    const byName = new Map(existing.map(({ id, name }) => [name.toLowerCase(), id]));
    const categoryIds = new Map<string, string>();
    let added = 0;
    for (const { id, name, icon, color, is_default } of categories) {
      const match = byName.get(name.toLowerCase());
      categoryIds.set(id, match ?? id);
      if (match) continue;
      await tx.execute(
        `INSERT INTO ${s.categories} (id, user_id, name, icon, color, is_default, sort_order, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        // After the account's own categories.
        [id, userId, name, icon, color, is_default, existing.length + added++, now()],
      );
    }

    for (const expense of expenses) {
      await tx.execute(
        `INSERT INTO ${s.expenses}
           (id, user_id, category_id, amount, title, merchant, expense_date, is_split, created_at,
            updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
        [
          expense.id,
          userId,
          categoryIds.get(expense.category_id),
          expense.amount,
          expense.title,
          expense.merchant,
          expense.expense_date,
          expense.created_at,
          now(),
        ],
      );
    }

    for (const { category_id, year, month, amount } of budgets) {
      const categoryId = category_id && categoryIds.get(category_id)!;
      if (await findBudget(tx, s, categoryId, year, month)) continue;
      await insertBudget(tx, s, userId, categoryId, year, month, Number(amount));
    }

    for (const payment of planned) {
      // A guest has no groups.
      await tx.execute(
        `INSERT INTO ${s.planned}
           (id, user_id, category_id, amount, title, merchant, repeat, start_date, next_date,
            end_date, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          payment.id,
          userId,
          payment.category_id && categoryIds.get(payment.category_id)!,
          payment.amount,
          payment.title,
          payment.merchant,
          payment.repeat,
          payment.start_date,
          payment.next_date,
          payment.end_date,
          payment.created_at,
          now(),
        ],
      );
    }

    await clearGuestTables(tx);
    return expenses.length;
  });
  resetGuestSeeding();
  return count;
}
