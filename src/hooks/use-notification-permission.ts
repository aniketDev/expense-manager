import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { prepareReminderChannel } from '@/utils/reminder';

type Permission = Pick<Notifications.NotificationPermissionsStatus, 'granted' | 'canAskAgain'>;

/**
 * Whether the phone lets the app show notifications, checked again when the person comes back
 * from the phone's settings. `null` until known.
 */
export function useNotificationPermission() {
  const [permission, setPermission] = useState<Permission | null>(null);

  const check = useCallback(
    () => Notifications.getPermissionsAsync().then(setPermission, () => {}),
    [],
  );

  useEffect(() => {
    check();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => subscription.remove();
  }, [check]);

  /** Asks with the phone's own question if needed. Gives whether notifications are allowed. */
  async function request() {
    await prepareReminderChannel();
    const result = await Notifications.requestPermissionsAsync();
    setPermission(result);
    return result.granted;
  }

  return { permission, requestPermission: request };
}
