import { useCallback, useState } from 'react';

import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import type { Tables } from '@/types/database.types';
import { supabase } from '@/utils/supabase';

export type GroupCategory = Pick<
  Tables<'group_categories'>,
  'id' | 'name' | 'icon' | 'color' | 'budget_amount'
>;

/** A group's own categories in their chosen order, reloaded whenever the screen gains focus. */
export function useGroupCategories(groupId: string) {
  // `null` until the first successful load.
  const [categories, setCategories] = useState<GroupCategory[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const { data, error } = await supabase
      .from('group_categories')
      .select('id, name, icon, color, budget_amount')
      .eq('group_id', groupId)
      .order('sort_order')
      .order('name');

    if (data) setCategories(data);
    setError(error?.message ?? null);
  }, [groupId]);

  useLoadOnFocus(reload);

  // `setCategories` lets a screen show a new order before it is saved.
  return { categories, error, reload, setCategories };
}
