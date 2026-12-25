import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import type { Database } from '@/types/database.types';
import { supabase } from '@/utils/supabase';

type Table = keyof Database['public']['Tables'];

/** A table to watch, optionally only rows matching a filter such as `group_id=eq.<id>`. */
export type LiveWatch = { table: Table; filter?: string };

// Several rows often change together, such as an expense and its shares, so wait for the burst.
const DEBOUNCE_MS = 400;

let channelCount = 0;

/**
 * Calls `reload` when another device changes a watched table, and when the app returns to the
 * foreground, since changes made while it was in the background were missed.
 *
 * Realtime sends inserts and updates only for rows the user can read. It can't check access for
 * deletes, which arrive for every row with only the id, so deletes aren't filtered; a delete
 * elsewhere just causes a harmless reload.
 *
 * @param key Identifies what is watched, such as a group's id; changing it resubscribes. `null`
 *   watches nothing, such as for a guest, who has no groups.
 */
export function useLiveReload(key: string | null, watches: LiveWatch[], reload: () => void) {
  // The latest values, so the subscription doesn't restart on every render.
  const latest = useRef({ watches, reload });
  useEffect(() => {
    latest.current = { watches, reload };
  });

  useEffect(() => {
    if (key === null) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const scheduleReload = () => {
      clearTimeout(timer);
      timer = setTimeout(() => latest.current.reload(), DEBOUNCE_MS);
    };

    // A unique name, since a screen can be open twice in the navigation stack.
    const channel = supabase.channel(`live:${key}:${++channelCount}`);
    for (const { table, filter } of latest.current.watches) {
      for (const event of ['INSERT', 'UPDATE'] as const) {
        channel.on('postgres_changes', { event, schema: 'public', table, filter }, scheduleReload);
      }
      channel.on('postgres_changes', { event: 'DELETE', schema: 'public', table }, scheduleReload);
    }
    channel.subscribe((status, error) => {
      // Screens still reload on focus, so a failed subscription only loses the live part.
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        console.warn(`Live updates unavailable (${key}): ${error?.message ?? status}`);
      }
    });

    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') scheduleReload();
    });

    return () => {
      clearTimeout(timer);
      appState.remove();
      supabase.removeChannel(channel);
    };
  }, [key]);
}
