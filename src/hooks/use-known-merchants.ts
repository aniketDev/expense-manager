import { useCallback, useState } from 'react';

import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { toKnownMerchants, type KnownMerchant } from '@/utils/merchant';
import { supabase } from '@/utils/supabase';

/** How many of a group's latest expenses to look through for merchants. */
const GROUP_SEARCHED = 500;

/** The merchants in a group's latest expenses, latest first, or `null` if they can't be loaded. */
export async function loadGroupMerchants(groupId: string) {
  const { data } = await supabase
    .from('group_expenses')
    .select('merchant, category:group_categories(id, name, icon)')
    .eq('group_id', groupId)
    .not('merchant', 'is', null)
    .order('expense_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(GROUP_SEARCHED);
  return data && toKnownMerchants(data);
}

/**
 * Merchants used before, latest first: in the user's personal expenses, or in a group's when
 * `groupId` is given. Empty until they load; they are only suggestions, so errors aren't shown.
 */
export function useKnownMerchants(groupId?: string) {
  const store = usePersonalStore();
  const [merchants, setMerchants] = useState<KnownMerchant[]>([]);

  const load = useCallback(async () => {
    if (!groupId) {
      const { data } = await store.knownMerchants();
      if (data) setMerchants(data);
      return;
    }
    const merchants = await loadGroupMerchants(groupId);
    if (merchants) setMerchants(merchants);
  }, [store, groupId]);
  useLoadOnFocus(load);

  return merchants;
}
