import { useCallback, useRef, useState } from 'react';

import type { Expense } from '@/data/personal/types';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { useReloadOnPersonalChange } from '@/hooks/use-reload-on-personal-change';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { getCurrentMonth } from '@/utils/date';

export type { Expense } from '@/data/personal/types';

type Result = {
  month: string | undefined;
  /** `null` until the first successful load. */
  expenses: Expense[] | null;
  error: string | null;
};

/**
 * The user's expenses for one month, reloaded whenever the screen gains focus.
 *
 * @param month First day of the month (`YYYY-MM-01`). Leave out for whichever month is current
 * at the time of loading.
 */
export function useMonthlyExpenses(month?: string) {
  const store = usePersonalStore();
  const [result, setResult] = useState<Result>({ month, expenses: null, error: null });
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latestRequest.current;
    const { data, error } = await store.monthExpenses(month ?? getCurrentMonth());
    // A newer reload has started, so this response is out of date.
    if (request !== latestRequest.current) return;

    setResult((previous) => ({
      month,
      // After a failed reload, keep showing what we already had for the same month.
      expenses: data ?? (previous.month === month ? previous.expenses : null),
      error: error?.message ?? null,
    }));
  }, [store, month]);

  useLoadOnFocus(reload);

  useReloadOnPersonalChange(reload);

  // Never show one month's expenses under another month's name while the new month loads.
  const isLoaded = result.month === month;
  const expenses = isLoaded ? result.expenses : null;
  const error = isLoaded ? result.error : null;
  const total = expenses?.reduce((sum, expense) => sum + expense.amount, 0) ?? 0;

  return { expenses, total, error, reload };
}
