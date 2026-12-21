import { useCallback, useRef, useState } from 'react';

import { useAuthContext } from '@/hooks/use-auth-context';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import type { Tables } from '@/types/database.types';
import { toBudgetPeriod } from '@/utils/budget';
import { supabase } from '@/utils/supabase';

export type Budget = Pick<Tables<'budgets'>, 'id' | 'category_id' | 'amount'>;

type Result = { month: string; budgets: Budget[] | null; error: string | null };

/**
 * The signed-in user's monthly budgets for one month, reloaded whenever the screen gains focus.
 * A budget with no `category_id` is the overall budget.
 *
 * @param month First day of the month (`YYYY-MM-01`).
 */
export function useBudgets(month: string) {
  const { session } = useAuthContext();
  const userId = session?.user.id;
  const [result, setResult] = useState<Result>({ month, budgets: null, error: null });
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    if (!userId) return;
    const request = ++latestRequest.current;
    const { data, error } = await supabase
      .from('budgets')
      .select('id, category_id, amount')
      .eq('user_id', userId)
      .eq('period', 'monthly')
      .match(toBudgetPeriod(month));
    // A newer reload has started, so this response is out of date.
    if (request !== latestRequest.current) return;

    setResult((previous) => ({
      month,
      // After a failed reload, keep showing what we already had for the same month.
      budgets: data ?? (previous.month === month ? previous.budgets : null),
      error: error?.message ?? null,
    }));
  }, [userId, month]);

  useLoadOnFocus(reload);

  // Never show one month's budgets under another month's name while the new month loads.
  const isLoaded = result.month === month;
  return {
    budgets: isLoaded ? result.budgets : null,
    error: isLoaded ? result.error : null,
    reload,
  };
}
