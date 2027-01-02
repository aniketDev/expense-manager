import { useCallback, useState } from 'react';

import type { Expense } from '@/data/personal/types';
import { loadGroupCategories, type GroupCategory } from '@/hooks/use-group-categories';
import { loadGroupMerchants } from '@/hooks/use-known-merchants';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { getUseStart } from '@/utils/category-order';
import { loadAll } from '@/utils/load-all';
import type { KnownMerchant } from '@/utils/merchant';
import { supabase } from '@/utils/supabase';

type GroupForReview = {
  categories: GroupCategory[];
  merchants: KnownMerchant[];
  /** Recent ones, from everyone in the group. */
  expenses: Expense[];
};

/**
 * What a payment needs to be added to a group. Nothing about the payment is sent to load it: the
 * same is asked for whatever was found in the messages.
 *
 * @param groupId `null` while no group is chosen.
 */
export function useGroupForReview(groupId: string | null) {
  // By group, so that one group's categories never show for another, and going back is instant.
  const [loaded, setLoaded] = useState<Record<string, GroupForReview>>({});
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  const reload = useCallback(async () => {
    if (!groupId) return;
    const [categories, merchants, expenses] = await Promise.all([
      loadGroupCategories(groupId, true),
      loadGroupMerchants(groupId),
      loadAll((first, last) =>
        supabase
          .from('group_expenses')
          .select(
            'id, amount, title, merchant, expense_date, category:group_categories(id, name, icon, color)',
          )
          .eq('group_id', groupId)
          .gte('expense_date', getUseStart())
          .order('id')
          .range(first, last),
      ),
    ]);
    const { data } = categories;
    // Without the expenses, a payment someone already added would look new.
    const error = categories.error ?? expenses.error?.message ?? null;
    if (data && expenses.data) {
      const group = {
        categories: data,
        merchants: merchants ?? [],
        expenses: expenses.data,
      };
      setLoaded((loaded) => ({ ...loaded, [groupId]: group }));
    }
    setErrors((errors) => ({ ...errors, [groupId]: error }));
  }, [groupId]);
  useLoadOnFocus(reload);

  return { loaded, error: groupId ? (errors[groupId] ?? null) : null, reload };
}
