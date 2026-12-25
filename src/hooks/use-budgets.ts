import { useCallback, useRef, useState } from 'react';

import type { Budget } from '@/data/personal/types';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { useReloadOnPersonalChange } from '@/hooks/use-reload-on-personal-change';
import { usePersonalStore } from '@/hooks/use-personal-store';

export type { Budget } from '@/data/personal/types';

type Result = { month: string; budgets: Budget[] | null; error: string | null };

/**
 * The user's monthly budgets for one month, reloaded whenever the screen gains focus.
 * A budget with no `category_id` is the overall budget.
 *
 * @param month First day of the month (`YYYY-MM-01`).
 */
export function useBudgets(month: string) {
  const store = usePersonalStore();
  const [result, setResult] = useState<Result>({ month, budgets: null, error: null });
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latestRequest.current;
    const { data, error } = await store.monthBudgets(month);
    // A newer reload has started, so this response is out of date.
    if (request !== latestRequest.current) return;

    setResult((previous) => ({
      month,
      // After a failed reload, keep showing what we already had for the same month.
      budgets: data ?? (previous.month === month ? previous.budgets : null),
      error: error?.message ?? null,
    }));
  }, [store, month]);

  useLoadOnFocus(reload);

  useReloadOnPersonalChange(reload);

  // Never show one month's budgets under another month's name while the new month loads.
  const isLoaded = result.month === month;
  return {
    budgets: isLoaded ? result.budgets : null,
    error: isLoaded ? result.error : null,
    reload,
  };
}
