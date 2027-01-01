import { DEFAULT_CATEGORIES } from '@/constants/default-categories';
import type { Category } from '@/hooks/use-categories';
import { toDateString } from '@/utils/date';
import { supabase } from '@/utils/supabase';

/** How many days back to count how much each category is used. */
const USE_DAYS = 90;

export function getUseStart() {
  const date = new Date();
  date.setDate(date.getDate() - USE_DAYS);
  return toDateString(date);
}

const DEFAULT_NAMES = new Set(DEFAULT_CATEGORIES.map(({ name }) => name));

/**
 * Whether someone has dragged their categories into another order. Everyone starts with the default
 * ones in alphabetical order, and added ones go to the end.
 */
function hasOwnOrder(categories: { name: string }[]) {
  const names = categories.map(({ name }) => name);
  const start = names.slice(0, names.findLastIndex((name) => DEFAULT_NAMES.has(name)) + 1);
  return start.some((name, index) => index > 0 && start[index - 1].localeCompare(name) > 0);
}

/**
 * The most used categories first, for choosing one, unless they have an order of the user's own.
 *
 * @param used The category of each recent expense.
 */
export function orderByUse<T extends { id: string; name: string }>(
  categories: T[],
  used: string[],
) {
  if (hasOwnOrder(categories)) return categories;
  const counts = new Map<string, number>();
  for (const id of used) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...categories].sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0));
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
