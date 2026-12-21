import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';

/**
 * Loads a screen's data when it mounts, and again whenever it regains focus.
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
}
