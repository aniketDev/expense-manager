import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

const KEY = 'spendnest.welcome-seen';

/**
 * Whether to show the welcome screens: once, on first launch. `null` while reading the phone's
 * storage. People who are already signed in, from before the screens existed, never see them.
 */
export function useWelcome(isSignedIn: boolean, isInitialized: boolean) {
  const [shouldShow, setShouldShow] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isInitialized || shouldShow !== null) return;
    AsyncStorage.getItem(KEY)
      .then((seen) => setShouldShow(!seen && !isSignedIn))
      // Storage failing is no reason to block the app.
      .catch(() => setShouldShow(false));
  }, [isInitialized, isSignedIn, shouldShow]);

  function finish() {
    setShouldShow(false);
    AsyncStorage.setItem(KEY, new Date().toISOString()).catch(() => {});
  }

  return { shouldShow, finish };
}
