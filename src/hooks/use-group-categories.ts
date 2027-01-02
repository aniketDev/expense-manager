import { useCallback, useState } from 'react';

import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import type { Tables } from '@/types/database.types';
import { getUseStart, orderByUse } from '@/utils/category-order';
import { supabase } from '@/utils/supabase';

export type GroupCategory = Pick<
  Tables<'group_categories'>,
  'id' | 'name' | 'icon' | 'color' | 'budget_amount'
>;

/** Loads a group's categories; `byUse` is explained at `useGroupCategories`. */
export async function loadGroupCategories(groupId: string, byUse: boolean) {
  const [{ data, error }, used] = await Promise.all([
    supabase
      .from('group_categories')
      .select('id, name, icon, color, budget_amount')
      .eq('group_id', groupId)
      .order('sort_order')
      .order('name'),
    // The latest thousand, the most Supabase returns, are enough to tell.
    byUse
      ? supabase
          .from('group_expenses')
          .select('category_id')
          .eq('group_id', groupId)
          .gte('expense_date', getUseStart())
          .order('expense_date', { ascending: false })
      : null,
  ]);
  const categories: GroupCategory[] | null =
    data && used?.data
      ? orderByUse(
          data,
          used.data.map(({ category_id }) => category_id),
        )
      : data;
  return { data: categories, error: error?.message ?? null };
}

/**
 * A group's own categories in their chosen order, reloaded whenever the screen gains focus.
 *
 * @param groupId `null` loads nothing. After a change, the last group's stay until the new ones load.
 * @param byUse Puts the most used first, for choosing one, unless the group has its own order.
 */
export function useGroupCategories(groupId: string | null, byUse = false) {
  // `null` until the first successful load.
  const [categories, setCategories] = useState<GroupCategory[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!groupId) return;
    const { data, error } = await loadGroupCategories(groupId, byUse);
    if (data) setCategories(data);
    setError(error);
  }, [groupId, byUse]);

  useLoadOnFocus(reload);

  // `setCategories` lets a screen show a new order before it is saved.
  return { categories, error, reload, setCategories };
}
