import { useCallback, useRef, useState } from 'react';

import type { Category } from '@/data/personal/types';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { useReloadOnPersonalChange } from '@/hooks/use-reload-on-personal-change';
import { usePersonalStore } from '@/hooks/use-personal-store';

export type { Category } from '@/data/personal/types';

/** The user's categories in their chosen order, reloaded whenever the screen gains focus. */
export function useCategories() {
  const store = usePersonalStore();
  // `null` until the first successful load.
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latestRequest.current;
    const { data, error } = await store.listCategories();
    // A newer reload has started, so this response is out of date.
    if (request !== latestRequest.current) return;

    if (data) setCategories(data);
    setError(error?.message ?? null);
  }, [store]);

  useLoadOnFocus(reload);

  useReloadOnPersonalChange(reload);

  // `setCategories` lets a screen show a new order before it is saved.
  return { categories, error, reload, setCategories };
}
