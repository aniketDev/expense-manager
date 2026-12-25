import { addNetworkStateListener, getNetworkStateAsync } from 'expo-network';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';

import { isOffline } from '@/hooks/use-is-offline';

/**
 * Loads a screen's data when it mounts, again whenever it regains focus, and when the connection
 * comes back, so an error shown while offline clears itself.
 *
 * `useFocusEffect` alone is not enough: Home gets no focus event when it replaces the login
 * screen after sign-in, so it would never load. A screen that mounts focused loads twice.
 *
 * Wrap `load` in `useCallback`.
 */
export function useLoadOnFocus(load: () => Promise<void>) {
  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  useEffect(() => {
    let wasOffline = false;
    getNetworkStateAsync()
      .then((state) => {
        wasOffline = isOffline(state);
      })
      .catch(() => {});
    const subscription = addNetworkStateListener((state) => {
      const offline = isOffline(state);
      if (wasOffline && !offline) load();
      wasOffline = offline;
    });
    return () => subscription.remove();
  }, [load]);
}
