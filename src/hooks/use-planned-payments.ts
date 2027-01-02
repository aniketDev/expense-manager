import { useCallback, useState } from 'react';

import type { PlannedPayment } from '@/data/personal/types';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { useReloadOnPersonalChange } from '@/hooks/use-reload-on-personal-change';

/** The user's payments to come, soonest first. Kept up to date with changes on the phone. */
export function usePlannedPayments() {
  const store = usePersonalStore();
  // `null` until the first successful load.
  const [payments, setPayments] = useState<PlannedPayment[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const { data, error } = await store.plannedPayments();
    if (data) setPayments(data);
    setError(error?.message ?? null);
  }, [store]);

  useLoadOnFocus(reload);
  useReloadOnPersonalChange(reload);

  return { payments, error, reload };
}
