import { useCallback, useRef, useState } from 'react';

import { PERSONAL } from '@/components/add-to-row';
import { ALL } from '@/components/place-switcher';
import type { PersonalStore, Expense } from '@/data/personal/types';
import { useAuthContext } from '@/hooks/use-auth-context';
import { loadGroupExpenses, type GroupExpense } from '@/hooks/use-group-expenses';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { useReloadOnPersonalChange } from '@/hooks/use-reload-on-personal-change';
import { addMonths } from '@/utils/date';
import { loadMyShares, type MyShare } from '@/utils/group-shares';

/** An expense in a month's list. Its amount is what counts towards the total there. */
export type ListedExpense = Expense & {
  /** The user's part of a group expense, in the list of everything they spent. */
  share?: MyShare;
  /** In one group's list, where whole expenses count. */
  groupExpense?: GroupExpense;
};

type Loaded =
  { data: ListedExpense[]; error: null } | { data: null; error: { message: string } | null };

async function load(
  store: PersonalStore,
  userId: string | undefined,
  month: string,
  place: string,
): Promise<Loaded> {
  const end = addMonths(month, 1);
  if (place === PERSONAL || !userId) return store.monthExpenses(month);
  if (place !== ALL) {
    const { data, error } = await loadGroupExpenses(place, month, end);
    if (!data) return { data: null, error };
    return { data: data.map((expense) => ({ ...expense, groupExpense: expense })), error: null };
  }
  const [personal, shares] = await Promise.all([
    store.monthExpenses(month),
    loadMyShares(userId, month, end),
  ]);
  // Part of it would look like a complete, smaller total.
  if (!personal.data || !shares.data) {
    return { data: null, error: personal.error ?? shares.error };
  }
  return {
    data: [
      ...personal.data,
      ...shares.data.map((share): ListedExpense => ({
        id: share.id,
        amount: share.amount,
        title: share.title,
        merchant: share.merchant,
        expense_date: share.expense_date,
        category: share.category,
        share,
      })),
    ].sort((a, b) => b.expense_date.localeCompare(a.expense_date)),
    error: null,
  };
}

type Result = { key: string; expenses: ListedExpense[] | null; error: string | null };

/**
 * A month's expenses, newest first, reloaded whenever the screen gains focus.
 *
 * @param place `PERSONAL`; `ALL`, for those and the user's shares in groups; or a group's ID, for
 * everyone's expenses in it.
 */
export function useMonthSpending(month: string, place: string) {
  const store = usePersonalStore();
  const userId = useAuthContext().session?.user.id;
  const key = `${place}/${month}`;
  const [result, setResult] = useState<Result>({ key, expenses: null, error: null });
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latestRequest.current;
    const { data, error } = await load(store, userId, month, place);
    // A newer reload has started, so this response is out of date.
    if (request !== latestRequest.current) return;
    setResult((previous) => ({
      key,
      // After a failed reload, keep showing what we already had for the same month and place.
      expenses: data ?? (previous.key === key ? previous.expenses : null),
      error: error?.message ?? null,
    }));
  }, [store, userId, month, place, key]);

  useLoadOnFocus(reload);
  useReloadOnPersonalChange(reload);

  const isLoaded = result.key === key;
  const expenses = isLoaded ? result.expenses : null;
  return {
    expenses,
    total: expenses?.reduce((sum, { amount }) => sum + amount, 0) ?? 0,
    error: isLoaded ? result.error : null,
    reload,
  };
}
