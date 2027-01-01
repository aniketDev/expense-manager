import { useCallback, useRef, useState } from 'react';

import type { Category } from '@/data/personal/types';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { useReloadOnPersonalChange } from '@/hooks/use-reload-on-personal-change';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { getUseStart, orderByUse } from '@/utils/category-order';

export type { Category } from '@/data/personal/types';

/**
 * The user's categories in their chosen order, reloaded whenever the screen gains focus.
 *
 * @param byUse Puts the most used first, for choosing one, unless they have an order of their own.
 */
export function useCategories(byUse = false) {
  const store = usePersonalStore();
  // `null` until the first successful load.
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latestRequest.current;
    const [{ data, error }, used] = await Promise.all([
      store.listCategories(),
      byUse ? store.usedCategories(getUseStart()) : null,
    ]);
    // A newer reload has started, so this response is out of date.
    if (request !== latestRequest.current) return;

    if (data) setCategories(used?.data ? orderByUse(data, used.data) : data);
    setError(error?.message ?? null);
  }, [store, byUse]);

  useLoadOnFocus(reload);

  useReloadOnPersonalChange(reload);

  // `setCategories` lets a screen show a new order before it is saved.
  return { categories, error, reload, setCategories };
}
