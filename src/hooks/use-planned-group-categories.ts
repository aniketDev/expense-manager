import { useEffect, useState } from 'react';

import type { PlannedPayment } from '@/data/personal/types';
import type { Tables } from '@/types/database.types';
import { supabase } from '@/utils/supabase';

type GroupCategory = Pick<Tables<'group_categories'>, 'id' | 'name' | 'icon'>;

/**
 * The categories of payments planned for groups, which aren't kept on the phone. Without a
 * connection there are none, and those payments show their group instead.
 */
export function usePlannedGroupCategories(payments: PlannedPayment[] | null) {
  const [categories, setCategories] = useState<GroupCategory[]>([]);
  const ids = [...new Set(payments?.flatMap((payment) => payment.group_category_id ?? []))]
    .sort()
    .join();

  useEffect(() => {
    if (!ids) return;
    let isCurrent = true;
    supabase
      .from('group_categories')
      .select('id, name, icon')
      .in('id', ids.split(','))
      .then(({ data }) => {
        if (isCurrent && data) setCategories(data);
      });
    return () => {
      isCurrent = false;
    };
  }, [ids]);

  return categories;
}
