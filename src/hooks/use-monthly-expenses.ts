import { useCallback, useRef, useState } from 'react';

import { useAuthContext } from '@/hooks/use-auth-context';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { addMonths, getCurrentMonth } from '@/utils/date';
import { supabase } from '@/utils/supabase';

/** What `ExpenseRow` needs. Shared by every query that lists expenses. */
export const EXPENSE_COLUMNS =
  'id, amount, description, expense_date, category:categories(id, name, icon, color)';

function fetchMonthlyExpenses(userId: string, month: string) {
  return supabase
    .from('expenses')
    .select(EXPENSE_COLUMNS)
    .eq('user_id', userId)
    .gte('expense_date', month)
    .lt('expense_date', addMonths(month, 1))
    .order('expense_date', { ascending: false })
    .order('created_at', { ascending: false });
}

export type Expense = NonNullable<Awaited<ReturnType<typeof fetchMonthlyExpenses>>['data']>[number];

type Result = {
  month: string | undefined;
  /** `null` until the first successful load. */
  expenses: Expense[] | null;
  error: string | null;
};

/**
 * The signed-in user's expenses for one month, reloaded whenever the screen gains focus.
 *
 * @param month First day of the month (`YYYY-MM-01`). Leave out for whichever month is current
 * at the time of loading.
 */
export function useMonthlyExpenses(month?: string) {
  const { session } = useAuthContext();
  const userId = session?.user.id;
  const [result, setResult] = useState<Result>({ month, expenses: null, error: null });
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    if (!userId) return;
    const request = ++latestRequest.current;
    const { data, error } = await fetchMonthlyExpenses(userId, month ?? getCurrentMonth());
    // A newer reload has started, so this response is out of date.
    if (request !== latestRequest.current) return;

    setResult((previous) => ({
      month,
      // After a failed reload, keep showing what we already had for the same month.
      expenses: data ?? (previous.month === month ? previous.expenses : null),
      error: error?.message ?? null,
    }));
  }, [userId, month]);

  useLoadOnFocus(reload);

  // Never show one month's expenses under another month's name while the new month loads.
  const isLoaded = result.month === month;
  const expenses = isLoaded ? result.expenses : null;
  const error = isLoaded ? result.error : null;
  const total = expenses?.reduce((sum, expense) => sum + expense.amount, 0) ?? 0;

  return { expenses, total, error, reload };
}
