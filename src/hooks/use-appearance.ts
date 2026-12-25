import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Appearance as SystemAppearance } from 'react-native';

const KEY = 'spendnest.appearance';

export const APPEARANCES = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;

export type Appearance = (typeof APPEARANCES)[number]['value'];

/** Changes what `useColorScheme` returns everywhere, and the system's own dialogs. */
function apply(appearance: Appearance) {
  SystemAppearance.setColorScheme(appearance === 'system' ? 'unspecified' : appearance);
}

/**
 * Light, dark or the same as the phone. Kept on this phone only. `null` while reading the phone's
 * storage; the root layout waits for it, so that the app never opens in the wrong colours.
 */
export function useAppearance() {
  const [appearance, setAppearance] = useState<Appearance | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .catch(() => null)
      .then((saved) => {
        const known = APPEARANCES.find(({ value }) => value === saved)?.value ?? 'system';
        if (known !== 'system') apply(known);
        setAppearance(known);
      });
  }, []);

  function change(next: Appearance) {
    setAppearance(next);
    apply(next);
    AsyncStorage.setItem(KEY, next).catch(() => {});
  }

  return { appearance, setAppearance: change };
}
