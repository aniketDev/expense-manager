import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { toDateString } from '@/utils/date';

function subscribe(onChange: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  function waitForMidnight() {
    clearTimeout(timer);
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timer = setTimeout(() => {
      onChange();
      waitForMidnight();
    }, midnight.getTime() - now.getTime());
  }
  waitForMidnight();
  // The timer may not run while the phone sleeps.
  const subscription = AppState.addEventListener('change', (state) => {
    if (state !== 'active') return;
    onChange();
    waitForMidnight();
  });
  return () => {
    clearTimeout(timer);
    subscription.remove();
  };
}

const getToday = () => toDateString(new Date());

/** Today as `YYYY-MM-DD`, kept right while the app stays open. */
export const useToday = () => useSyncExternalStore(subscribe, getToday);
