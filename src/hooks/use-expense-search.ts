import { useCallback, useRef, useState } from 'react';

import type { Expense, ExpenseFilters } from '@/data/personal/types';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { useReloadOnPersonalChange } from '@/hooks/use-reload-on-personal-change';
import { usePersonalStore } from '@/hooks/use-personal-store';

export type { ExpenseFilters } from '@/data/personal/types';

const PAGE_SIZE = 50;

type Result = {
  /** The filters these expenses belong to, as JSON. */
  key: string | null;
  expenses: Expense[] | null;
  /** How many expenses match, including those not loaded yet. */
  count: number;
  /** What all of those add up to. */
  total: number;
  error: string | null;
};

/** Searches all of the user's expenses, a page at a time. */
export function useExpenseSearch(filters: ExpenseFilters) {
  const store = usePersonalStore();
  // Compared by content, so callers can pass a new object on every render.
  const key = JSON.stringify(filters);
  const [result, setResult] = useState<Result>({
    key: null,
    expenses: null,
    count: 0,
    total: 0,
    error: null,
  });
  const latestRequest = useRef(0);
  const loaded = useRef({ key, length: 0 });
  const isLoadingMore = useRef(false);

  const reload = useCallback(async () => {
    const request = ++latestRequest.current;
    // Coming back to the same search keeps every page that was already open.
    const length = loaded.current.key === key ? loaded.current.length : 0;
    const response = await store.searchExpenses(
      JSON.parse(key) as ExpenseFilters,
      0,
      Math.max(length, PAGE_SIZE),
    );
    const { data, error } = response;
    const { count, total } = response.error ? { count: null, total: null } : response;
    // A newer request has started, so this response is out of date.
    if (request !== latestRequest.current) return;

    if (data) loaded.current = { key, length: data.length };
    setResult((previous) => ({
      key,
      expenses: data ?? (previous.key === key ? previous.expenses : null),
      count: count ?? (previous.key === key ? previous.count : 0),
      total: total ?? (previous.key === key ? previous.total : 0),
      error: error?.message ?? null,
    }));
  }, [store, key]);

  useLoadOnFocus(reload);

  useReloadOnPersonalChange(reload);

  const isLoading = result.key !== key;
  const hasMore = !isLoading && !!result.expenses && result.expenses.length < result.count;

  async function loadMore() {
    if (!hasMore || isLoadingMore.current) return;
    isLoadingMore.current = true;
    // Not a new request number: that would cancel a reload still in progress.
    const request = latestRequest.current;
    const response = await store.searchExpenses(filters, loaded.current.length, PAGE_SIZE);
    isLoadingMore.current = false;
    if (request !== latestRequest.current) return;

    if (response.error) {
      const { error } = response;
      setResult((previous) => ({ ...previous, error: error.message }));
      return;
    }
    const { data, count, total } = response;
    loaded.current = { key, length: loaded.current.length + data.length };
    setResult((previous) => {
      // An expense added on another device can push one we already have onto this page.
      const known = new Set(previous.expenses?.map((expense) => expense.id));
      return {
        key,
        expenses: [...(previous.expenses ?? []), ...data.filter(({ id }) => !known.has(id))],
        count,
        total,
        error: null,
      };
    });
  }

  return { ...result, isLoading, hasMore, loadMore, reload };
}
