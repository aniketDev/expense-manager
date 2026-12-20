import { useCallback, useRef, useState } from 'react';

import { useAuthContext } from '@/hooks/use-auth-context';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { getCurrentMonthRange } from '@/utils/date';
import { supabase } from '@/utils/supabase';

function fetchMonthlyExpenses(userId: string) {
  const { start, end } = getCurrentMonthRange();

  return supabase
    .from('expenses')
    .select('id, amount, description, expense_date, category:categories(name, icon, color)')
    .eq('user_id', userId)
    .gte('expense_date', start)
    .lt('expense_date', end)
    .order('expense_date', { ascending: false })
    .order('created_at', { ascending: false });
}

export type Expense = NonNullable<Awaited<ReturnType<typeof fetchMonthlyExpenses>>['data']>[number];

/** The signed-in user's expenses for the current month, reloaded whenever the screen gains focus. */
export function useMonthlyExpenses() {
  const { session } = useAuthContext();
  const userId = session?.user.id;
  // `null` until the first successful load.
  const [expenses, setExpenses] = useState<Expense[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    if (!userId) return;
    const request = ++latestRequest.current;
    const { data, error } = await fetchMonthlyExpenses(userId);
    // A newer reload has started, so this response is out of date.
    if (request !== latestRequest.current) return;

    if (data) setExpenses(data);
    setError(error?.message ?? null);
  }, [userId]);

  useLoadOnFocus(reload);

  const total = expenses?.reduce((sum, expense) => sum + expense.amount, 0) ?? 0;

  return { expenses, total, error, reload };
}
