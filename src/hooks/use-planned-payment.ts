import { useCallback, useState } from 'react';

import type { PlannedPayment } from '@/data/personal/types';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { usePersonalStore } from '@/hooks/use-personal-store';

/** One payment to come, for a form about it: it stays as it was when first loaded.
 * `null` loads nothing. */
export function usePlannedPayment(id: string | null) {
  const store = usePersonalStore();
  const [payment, setPayment] = useState<PlannedPayment | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!id) return;
    const { data, error } = await store.getPlannedPayment(id);
    if (data) setPayment((payment) => payment ?? data);
    setError(error?.message ?? (data ? null : 'This payment was paid, skipped or deleted.'));
  }, [store, id]);
  useLoadOnFocus(reload);

  return { payment, error, reload };
}
