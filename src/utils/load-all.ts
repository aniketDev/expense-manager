import type { PostgrestError } from '@supabase/supabase-js';

/** The most rows Supabase returns for one request, also for the lists inside a row. */
export const MAX_ROWS = 1000;

/**
 * Loads every row of a query, a page at a time. Give `fetchPage` a query with a fixed order, ending
 * with the id, and pass both numbers to `range()`.
 */
export async function loadAll<T extends { id: string }>(
  fetchPage: (
    first: number,
    last: number,
  ) => PromiseLike<{ data: T[] | null; error: PostgrestError | null }>,
): Promise<{ data: T[]; error: null } | { data: null; error: PostgrestError | null }> {
  // By id, as a row added while loading can push one we already have onto the next page.
  const rows = new Map<string, T>();
  for (let first = 0; ; first += MAX_ROWS) {
    const { data, error } = await fetchPage(first, first + MAX_ROWS - 1);
    if (error || !data) return { data: null, error };
    for (const row of data) rows.set(row.id, row);
    if (data.length < MAX_ROWS) return { data: [...rows.values()], error: null };
  }
}
