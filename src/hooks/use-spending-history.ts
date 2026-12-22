import type { PostgrestError } from '@supabase/supabase-js';
import { useCallback, useRef, useState } from 'react';

import { useAuthContext } from '@/hooks/use-auth-context';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import type { Category } from '@/hooks/use-categories';
import { addMonths } from '@/utils/date';
import { supabase } from '@/utils/supabase';

export type SpendingEntry = {
  amount: number;
  expense_date: string;
  category: Category;
  /** The member who paid; only for group spending. */
  paid_by?: string;
};

type Page = { data: SpendingEntry[] | null; count: number | null; error: PostgrestError | null };

/** Whose spending: the signed-in user's own, or one group's. */
type Source = { userId: string; groupId?: undefined } | { groupId: string; userId?: undefined };

function fetchPage({ userId, groupId }: Source, from: string, to: string, offset: number) {
  const query = groupId
    ? supabase
        .from('group_expenses')
        .select('amount, expense_date, paid_by, category:group_categories(id, name, icon, color)', {
          count: 'exact',
        })
        .eq('group_id', groupId)
    : supabase
        .from('expenses')
        .select('amount, expense_date, category:categories(id, name, icon, color)', {
          count: 'exact',
        })
        .eq('user_id', userId!);
  return query
    .gte('expense_date', from)
    .lt('expense_date', to)
    .order('expense_date')
    .order('id')
    .range(offset, offset + 999) as PromiseLike<Page>;
}

/** Loads every expense in the range, a page at a time, since the API caps rows per request. */
async function fetchSpending(source: Source, from: string, to: string) {
  const entries: SpendingEntry[] = [];
  for (;;) {
    const { data, count, error } = await fetchPage(source, from, to, entries.length);
    if (error || !data) return { data: null, error };
    entries.push(...data);
    if (data.length === 0 || entries.length >= (count ?? 0)) return { data: entries, error: null };
  }
}

type Result = { key: string; entries: SpendingEntry[] | null; error: string | null };

/**
 * Spending in `month` and the months before it, reloaded whenever the screen gains focus: the
 * signed-in user's personal spending, or a group's when `groupId` is given.
 *
 * @param month First day of the last month (`YYYY-MM-01`).
 * @param count How many months, including `month`.
 */
export function useSpendingHistory(month: string, count: number, groupId?: string) {
  const { session } = useAuthContext();
  const userId = session?.user.id;
  const key = `${groupId ?? 'personal'}/${month}/${count}`;
  const [result, setResult] = useState<Result>({ key, entries: null, error: null });
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    const source: Source | null = groupId ? { groupId } : userId ? { userId } : null;
    if (!source) return;
    const request = ++latestRequest.current;
    const { data, error } = await fetchSpending(
      source,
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
  }, [userId, groupId, month, count, key]);

  useLoadOnFocus(reload);

  const isLoaded = result.key === key;
  return {
    entries: isLoaded ? result.entries : null,
    error: isLoaded ? result.error : null,
    reload,
  };
}
