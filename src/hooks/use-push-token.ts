import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useAuthContext } from '@/hooks/use-auth-context';
import { syncPushToken } from '@/utils/push';

/**
 * Keeps group notifications coming to this phone for whoever is signed in. Checked again when the
 * app returns to the foreground, as after allowing notifications. Use once, in the root layout.
 */
export function usePushToken() {
  const { session } = useAuthContext();
  const userId = session?.user.id;

  useEffect(() => {
    syncPushToken(userId);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncPushToken(userId);
    });
    return () => subscription.remove();
  }, [userId]);
}
