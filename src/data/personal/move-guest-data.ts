import { BUDGET_CONFLICT_COLUMNS } from '@/utils/budget';
import { supabase } from '@/utils/supabase';

import { clearGuestData, readGuestData } from './local';

const BATCH = 500;

async function check<T extends { error: { message: string } | null }>(request: PromiseLike<T>) {
  const result = await request;
  if (result.error) throw new Error(result.error.message);
  return result;
}

/**
 * Moves what a guest recorded on this phone into the account they just signed in to, then empties
 * the phone's copy. Categories are matched by name, ignoring case, and the account's own budgets
 * win over the guest's. Safe to run again after a failure: rows keep their ids, so nothing is added
 * twice. Throws if anything fails, leaving the phone's copy in place.
 *
 * @returns How many expenses were moved; 0 when there was nothing to move.
 */
export async function moveGuestData(userId: string) {
  const guest = await readGuestData();
  if (!guest) return 0;

  const { data: existing } = await check(
    supabase.from('categories').select('id, name').eq('user_id', userId),
  );
  const byName = new Map(existing!.map(({ id, name }) => [name.toLowerCase(), id]));
  const categoryIds = new Map<string, string>();
  const newCategories = [];
  for (const { id, name, icon, color } of guest.categories) {
    const match = byName.get(name.toLowerCase());
    categoryIds.set(id, match ?? id);
    if (!match) {
      newCategories.push({
        id,
        user_id: userId,
        name,
        icon,
        color,
        // After the account's own categories.
        sort_order: existing!.length + newCategories.length,
      });
    }
  }
  if (newCategories.length) {
    await check(
      supabase
        .from('categories')
        .upsert(newCategories, { onConflict: 'id', ignoreDuplicates: true }),
    );
  }

  const expenses = guest.expenses.map((expense) => ({
    ...expense,
    user_id: userId,
    category_id: categoryIds.get(expense.category_id)!,
  }));
  for (let start = 0; start < expenses.length; start += BATCH) {
    await check(
      supabase
        .from('expenses')
        .upsert(expenses.slice(start, start + BATCH), { onConflict: 'id', ignoreDuplicates: true }),
    );
  }

  if (guest.budgets.length) {
    await check(
      supabase.from('budgets').upsert(
        guest.budgets.map(({ category_id, year, month, amount }) => ({
          user_id: userId,
          category_id: category_id && categoryIds.get(category_id)!,
          year,
          month,
          amount,
          period: 'monthly',
        })),
        { onConflict: BUDGET_CONFLICT_COLUMNS, ignoreDuplicates: true },
      ),
    );
  }

  await clearGuestData();
  return guest.expenses.length;
}
