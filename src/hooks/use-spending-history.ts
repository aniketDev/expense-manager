import type { PostgrestError } from '@supabase/supabase-js';
import { useCallback, useRef, useState } from 'react';

import { PERSONAL } from '@/components/add-to-row';
import { ALL } from '@/components/place-switcher';
import type { PersonalStore } from '@/data/personal/types';
import { useAuthContext } from '@/hooks/use-auth-context';
import type { Category } from '@/hooks/use-categories';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { useReloadOnPersonalChange } from '@/hooks/use-reload-on-personal-change';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { addMonths } from '@/utils/date';
import { loadMyShares } from '@/utils/group-shares';
import { supabase } from '@/utils/supabase';

export type SpendingEntry = {
  amount: number;
  expense_date: string;
  merchant: string | null;
  category: Category;
  /** The member who paid; only for group spending. */
  paid_by?: string;
  /** Where it was spent, in everything the user spent: `id` is `PERSONAL` or a group's. */
  place?: { id: string; name: string };
};

type Page = { data: SpendingEntry[] | null; count: number | null; error: PostgrestError | null };

function fetchGroupPage(groupId: string, from: string, to: string, offset: number) {
  return supabase
    .from('group_expenses')
    .select(
      'amount, expense_date, merchant, paid_by, category:group_categories(id, name, icon, color)',
      {
        count: 'exact',
      },
    )
    .eq('group_id', groupId)
    .gte('expense_date', from)
    .lt('expense_date', to)
    .order('expense_date')
    .order('id')
    .range(offset, offset + 999) as PromiseLike<Page>;
}

/** Loads every expense in the range, a page at a time, since the API caps rows per request. */
async function fetchGroupSpending(groupId: string, from: string, to: string) {
  const entries: SpendingEntry[] = [];
  for (;;) {
    const { data, count, error } = await fetchGroupPage(groupId, from, to, entries.length);
    if (error || !data) return { data: null, error };
    entries.push(...data);
    if (data.length === 0 || entries.length >= (count ?? 0)) return { data: entries, error: null };
  }
}

/** The user's personal expenses and their shares in groups, the oldest first. */
async function fetchAllSpending(store: PersonalStore, userId: string, from: string, to: string) {
  const [personal, shares] = await Promise.all([
    store.spending(from, to),
    loadMyShares(userId, from, to),
  ]);
  // Part of it would look like a complete, smaller total.
  if (!personal.data || !shares.data) {
    return { data: null, error: personal.error ?? shares.error };
  }
  const entries: SpendingEntry[] = [
    ...personal.data.map((entry) => ({ ...entry, place: { id: PERSONAL, name: 'Personal' } })),
    ...shares.data.map(({ amount, expense_date, merchant, category, group }) => ({
      amount,
      expense_date,
      merchant,
      category,
      place: group,
    })),
  ];
  return {
    data: entries.sort((a, b) => a.expense_date.localeCompare(b.expense_date)),
    error: null,
  };
}

type Result = { key: string; entries: SpendingEntry[] | null; error: string | null };

/**
 * Spending in `month` and the months before it, reloaded whenever the screen gains focus.
 *
 * @param month First day of the last month (`YYYY-MM-01`).
 * @param count How many months, including `month`.
 * @param place `PERSONAL`; `ALL`, for that and the user's shares in groups; or a group's ID, for
 * everyone's spending in it.
 */
export function useSpendingHistory(month: string, count: number, place: string) {
  const store = usePersonalStore();
  const userId = useAuthContext().session?.user.id;
  const key = `${place}/${month}/${count}`;
  const [result, setResult] = useState<Result>({ key, entries: null, error: null });
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    const from = addMonths(month, 1 - count);
    const to = addMonths(month, 1);
    const request = ++latestRequest.current;
    const { data, error } = await (place === PERSONAL || !userId
      ? store.spending(from, to)
      : place === ALL
        ? fetchAllSpending(store, userId, from, to)
        : fetchGroupSpending(place, from, to));
    // A newer reload has started, so this response is out of date.
    if (request !== latestRequest.current) return;

    setResult((previous) => ({
      key,
      // After a failed reload, keep showing what we already had for the same range.
      entries: data ?? (previous.key === key ? previous.entries : null),
      error: error?.message ?? null,
    }));
  }, [store, userId, place, month, count, key]);

  useLoadOnFocus(reload);

  useReloadOnPersonalChange(reload);

  const isLoaded = result.key === key;
  return {
    entries: isLoaded ? result.entries : null,
    error: isLoaded ? result.error : null,
    reload,
  };
}
