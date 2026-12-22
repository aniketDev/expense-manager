import type { Category } from '@/hooks/use-categories';
import { supabase } from '@/utils/supabase';

/** Saves the order of every personal category in one request, numbering them from 0. */
export function saveCategoryOrder(userId: string, categories: Category[]) {
  return supabase.from('categories').upsert(
    categories.map(({ id, name, icon, color }, index) => ({
      id,
      user_id: userId,
      name,
      icon,
      color,
      sort_order: index,
    })),
    { onConflict: 'id' },
  );
}

/** Saves the order of every category in a group in one request. Budgets are left alone. */
export function saveGroupCategoryOrder(groupId: string, categories: Category[]) {
  return supabase.from('group_categories').upsert(
    categories.map(({ id, name, icon, color }, index) => ({
      id,
      group_id: groupId,
      name,
      icon,
      color,
      sort_order: index,
    })),
    { onConflict: 'id' },
  );
}
