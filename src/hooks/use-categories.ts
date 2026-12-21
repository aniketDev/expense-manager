import { useCallback, useState } from 'react';

import { useAuthContext } from '@/hooks/use-auth-context';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import type { Tables } from '@/types/database.types';
import { supabase } from '@/utils/supabase';

export type Category = Pick<Tables<'categories'>, 'id' | 'name' | 'icon' | 'color'>;

/** The signed-in user's categories in their chosen order, reloaded whenever the screen gains focus. */
export function useCategories() {
  const { session } = useAuthContext();
  const userId = session?.user.id;
  // `null` until the first successful load.
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase
      .from('categories')
      .select('id, name, icon, color')
      .eq('user_id', userId)
      .order('sort_order')
      // New accounts start with every category at 0, so ties fall back to the name.
      .order('name');

    if (data) setCategories(data);
    setError(error?.message ?? null);
  }, [userId]);

  useLoadOnFocus(reload);

  // `setCategories` lets a screen show a new order before it is saved.
  return { categories, error, reload, setCategories };
}
