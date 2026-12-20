import { useCallback, useRef, useState } from 'react';

import { useAuthContext } from '@/hooks/use-auth-context';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { EXPENSE_COLUMNS, type Expense } from '@/hooks/use-monthly-expenses';
import { buildTextFilter } from '@/utils/search';
import { supabase } from '@/utils/supabase';

const PAGE_SIZE = 50;

export type ExpenseFilters = {
  text: string;
  /** Categories whose name matches `text`, so that they count as matches too. */
  textCategoryIds: string[];
  categoryId: string | null;
  /** `YYYY-MM-DD`, inclusive. */
  from: string | null;
  to: string | null;
};

function fetchExpenses(userId: string, filters: ExpenseFilters, start: number, size: number) {
  let query = supabase
    .from('expenses')
    .select(EXPENSE_COLUMNS, { count: 'exact' })
    .eq('user_id', userId);

  if (filters.text) query = query.or(buildTextFilter(filters.text, filters.textCategoryIds));
  if (filters.categoryId) query = query.eq('category_id', filters.categoryId);
  if (filters.from) query = query.gte('expense_date', filters.from);
  if (filters.to) query = query.lte('expense_date', filters.to);

  return (
    query
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false })
      // Keeps pages consistent when several expenses were created at the same moment.
      .order('id')
      .range(start, start + size - 1)
  );
}

type Result = {
  /** The filters these expenses belong to, as JSON. */
  key: string | null;
  expenses: Expense[] | null;
  /** How many expenses match, including those not loaded yet. */
  count: number;
  error: string | null;
};

/** Searches all of the signed-in user's expenses, a page at a time. */
export function useExpenseSearch(filters: ExpenseFilters) {
  const { session } = useAuthContext();
  const userId = session?.user.id;
  // Compared by content, so callers can pass a new object on every render.
  const key = JSON.stringify(filters);
  const [result, setResult] = useState<Result>({
    key: null,
    expenses: null,
    count: 0,
    error: null,
  });
  const latestRequest = useRef(0);
  const loaded = useRef({ key, length: 0 });
  const isLoadingMore = useRef(false);

  const reload = useCallback(async () => {
    if (!userId) return;
    const request = ++latestRequest.current;
    // Coming back to the same search keeps every page that was already open.
    const length = loaded.current.key === key ? loaded.current.length : 0;
    const { data, count, error } = await fetchExpenses(
      userId,
      JSON.parse(key) as ExpenseFilters,
      0,
      Math.max(length, PAGE_SIZE),
    );
    // A newer request has started, so this response is out of date.
    if (request !== latestRequest.current) return;

    if (data) loaded.current = { key, length: data.length };
    setResult((previous) => ({
      key,
      expenses: data ?? (previous.key === key ? previous.expenses : null),
      count: count ?? (previous.key === key ? previous.count : 0),
      error: error?.message ?? null,
    }));
  }, [userId, key]);

  useLoadOnFocus(reload);

  const isLoading = result.key !== key;
  const hasMore = !isLoading && !!result.expenses && result.expenses.length < result.count;

  async function loadMore() {
    if (!userId || !hasMore || isLoadingMore.current) return;
    isLoadingMore.current = true;
    // Not a new request number: that would cancel a reload still in progress.
    const request = latestRequest.current;
    const { data, count, error } = await fetchExpenses(
      userId,
      filters,
      loaded.current.length,
      PAGE_SIZE,
    );
    isLoadingMore.current = false;
    if (request !== latestRequest.current) return;

    if (error) {
      setResult((previous) => ({ ...previous, error: error.message }));
      return;
    }
    loaded.current = { key, length: loaded.current.length + data.length };
    setResult((previous) => {
      // An expense added on another device can push one we already have onto this page.
      const known = new Set(previous.expenses?.map((expense) => expense.id));
      return {
        key,
        expenses: [...(previous.expenses ?? []), ...data.filter(({ id }) => !known.has(id))],
        count: count ?? previous.count,
        error: null,
      };
    });
  }

  return { ...result, isLoading, hasMore, loadMore, reload };
}
