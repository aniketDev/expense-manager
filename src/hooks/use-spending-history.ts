import { useCallback, useRef, useState } from 'react';

import { useAuthContext } from '@/hooks/use-auth-context';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import type { Expense } from '@/hooks/use-monthly-expenses';
import { addMonths } from '@/utils/date';
import { supabase } from '@/utils/supabase';

export type SpendingEntry = Pick<Expense, 'amount' | 'expense_date' | 'category'>;

/** Loads every expense in the range, a page at a time, since the API caps rows per request. */
async function fetchSpending(userId: string, from: string, to: string) {
  const entries: SpendingEntry[] = [];
  for (;;) {
    const { data, count, error } = await supabase
      .from('expenses')
      .select('amount, expense_date, category:categories(id, name, icon, color)', {
        count: 'exact',
      })
      .eq('user_id', userId)
      .gte('expense_date', from)
      .lt('expense_date', to)
      .order('expense_date')
      .order('id')
      .range(entries.length, entries.length + 999);

    if (error) return { data: null, error };
    entries.push(...data);
    if (data.length === 0 || entries.length >= (count ?? 0)) return { data: entries, error: null };
  }
}

type Result = { key: string; entries: SpendingEntry[] | null; error: string | null };

/**
 * The signed-in user's spending in `month` and the months before it, reloaded whenever the
 * screen gains focus.
 *
 * @param month First day of the last month (`YYYY-MM-01`).
 * @param count How many months, including `month`.
 */
export function useSpendingHistory(month: string, count: number) {
  const { session } = useAuthContext();
  const userId = session?.user.id;
  const key = `${month}/${count}`;
  const [result, setResult] = useState<Result>({ key, entries: null, error: null });
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    if (!userId) return;
    const request = ++latestRequest.current;
    const { data, error } = await fetchSpending(
      userId,
      addMonths(month, 1 - count),
      addMonths(month, 1),
    );
    // A newer reload has started, so this response is out of date.
    if (request !== latestRequest.current) return;

    setResult((previous) => ({
      key,
      // After a failed reload, keep showing what we already had for the same range.
      entries: data ?? (previous.key === key ? previous.entries : null),
      error: error?.message ?? null,
    }));
  }, [userId, month, count, key]);

  useLoadOnFocus(reload);

  const isLoaded = result.key === key;
  return {
    entries: isLoaded ? result.entries : null,
    error: isLoaded ? result.error : null,
    reload,
  };
}
