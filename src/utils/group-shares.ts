import type { Category } from '@/data/personal/types';
import { loadAll } from '@/utils/load-all';
import { supabase } from '@/utils/supabase';

/** A group expense the user shares in, with only their own part of it as the amount. */
export type MyShare = {
  /** The expense's own ID. */
  id: string;
  /** The user's share. */
  amount: number;
  title: string | null;
  merchant: string | null;
  expense_date: string;
  category: Category;
  group: { id: string; name: string };
  /** What the whole expense came to. */
  fullAmount: number;
  /** "You", or the name of whoever paid. */
  payer: string;
};

/**
 * The user's shares in all of their groups from `from` until before `to`, the oldest first. Groups
 * they have left are not among them, as they can no longer read those.
 */
export async function loadMyShares(userId: string, from: string, to: string) {
  const { data, error } = await loadAll((first, last) =>
    supabase
      .from('group_expense_shares')
      .select(
        `id, amount, member:group_members!inner(user_id),
         expense:group_expenses!inner(id, amount, title, merchant, expense_date,
           category:group_categories(id, name, icon, color),
           group:groups(id, name),
           payer:group_members!group_expenses_paid_by_fkey(user_id, display_name))`,
      )
      .eq('member.user_id', userId)
      // In an expense, but without a part to pay.
      .gt('amount', 0)
      .gte('expense.expense_date', from)
      .lt('expense.expense_date', to)
      .order('id')
      .range(first, last),
  );
  if (!data) return { data: null, error };
  const shares = data.map(
    ({ amount, expense: { amount: fullAmount, payer, ...expense } }): MyShare => ({
      ...expense,
      amount,
      fullAmount,
      payer: payer.user_id === userId ? 'You' : payer.display_name,
    }),
  );
  return {
    data: shares.sort((a, b) => a.expense_date.localeCompare(b.expense_date)),
    error: null,
  };
}
