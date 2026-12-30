import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import type { Database } from '@/types/database.types';
import { supabase } from '@/utils/supabase';

export type GroupInvite = Database['public']['Functions']['my_group_invites']['Returns'][number];

/**
 * Groups that have added the signed-in user's confirmed email as a member, waiting for the user
 * to join or decline. Reloaded whenever the screen gains focus, the app returns to the foreground,
 * or a notification arrives, as one may be about an invitation.
 */
export function useGroupInvites() {
  const [invites, setInvites] = useState<GroupInvite[]>([]);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const { data, error } = await supabase.rpc('my_group_invites');
    if (data) setInvites(data);
    setError(error?.message ?? null);
  }, []);

  useLoadOnFocus(reload);

  useEffect(() => {
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') reload();
    });
    const received = Notifications.addNotificationReceivedListener(() => {
      reload();
    });
    return () => {
      appState.remove();
      received.remove();
    };
  }, [reload]);

  return { invites, error, reload };
}
