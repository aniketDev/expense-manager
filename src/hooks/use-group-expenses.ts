import { useCallback, useState } from 'react';

import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import type { Tables } from '@/types/database.types';
import { loadAll } from '@/utils/load-all';
import { differentExpenses } from '@/utils/merchant';
import { supabase } from '@/utils/supabase';

export type GroupExpenseShare = Pick<
  Tables<'group_expense_shares'>,
  'id' | 'member_id' | 'amount' | 'percent'
>;

export type GroupExpense = Pick<
  Tables<'group_expenses'>,
  | 'id'
  | 'title'
  | 'merchant'
  | 'amount'
  | 'paid_by'
  | 'split_type'
  | 'expense_date'
  | 'created_by'
  | 'category_id'
> & {
  category: Pick<Tables<'group_categories'>, 'id' | 'name' | 'icon' | 'color'>;
  shares: GroupExpenseShare[];
};

export type GroupSettlement = Pick<
  Tables<'group_settlements'>,
  'id' | 'from_member' | 'to_member' | 'amount' | 'settled_on' | 'created_by'
>;

const EXPENSE_COLUMNS =
  'id, title, merchant, amount, paid_by, split_type, expense_date, created_by, category_id, category:group_categories(id, name, icon, color), shares:group_expense_shares(id, member_id, amount, percent)';

/** A group's expenses, newest first: all of them, or those from `from` until before `to`. */
export function loadGroupExpenses(groupId: string, from?: string, to?: string) {
  return loadAll((first, last) => {
    let query = supabase.from('group_expenses').select(EXPENSE_COLUMNS).eq('group_id', groupId);
    if (from) query = query.gte('expense_date', from);
    if (to) query = query.lt('expense_date', to);
    return query
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id')
      .range(first, last);
  });
}

/** How many of a group's latest expenses to look through for different ones to repeat. */
const RECENT_SEARCHED = 100;

/** Different expenses from a group's latest, or `null` if they can't be loaded. */
export async function loadRecentGroupExpenses(groupId: string, count: number) {
  const { data } = await supabase
    .from('group_expenses')
    .select(EXPENSE_COLUMNS)
    .eq('group_id', groupId)
    .or('merchant.not.is.null,title.not.is.null')
    .order('expense_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(RECENT_SEARCHED);
  return data && differentExpenses(data, count);
}

/** One group expense; `data` is `null` without an error if it is gone. */
export const loadGroupExpense = (expenseId: string) =>
  supabase.from('group_expenses').select(EXPENSE_COLUMNS).eq('id', expenseId).maybeSingle();

/** A group's expenses, newest first, and its settlements, reloaded whenever the screen gains focus. */
export function useGroupActivity(groupId: string) {
  // `null` until the first successful load.
  const [activity, setActivity] = useState<{
    expenses: GroupExpense[];
    settlements: GroupSettlement[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const [expenses, settlements] = await Promise.all([
      loadGroupExpenses(groupId),
      loadAll((first, last) =>
        supabase
          .from('group_settlements')
          .select('id, from_member, to_member, amount, settled_on, created_by')
          .eq('group_id', groupId)
          .order('settled_on', { ascending: false })
          .order('id')
          .range(first, last),
      ),
    ]);

    if (expenses.data && settlements.data) {
      setActivity({ expenses: expenses.data, settlements: settlements.data });
    }
    setError(expenses.error?.message ?? settlements.error?.message ?? null);
  }, [groupId]);

  useLoadOnFocus(reload);

  return { activity, error, reload };
}

/** One group expense and its shares. */
export function useGroupExpense(expenseId: string) {
  // `null` until loaded, or once the expense is gone.
  const [expense, setExpense] = useState<GroupExpense | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const { data, error } = await loadGroupExpense(expenseId);

    if (error) {
      setError(error.message);
      return;
    }
    setExpense(data);
    setError(data ? null : 'This expense was deleted.');
  }, [expenseId]);

  useLoadOnFocus(reload);

  return { expense, error, reload };
}
