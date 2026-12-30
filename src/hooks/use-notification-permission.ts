import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useAuthContext } from '@/hooks/use-auth-context';
import { prepareGroupChannel, syncPushToken } from '@/utils/push';
import { prepareReminderChannel } from '@/utils/reminder';

type Permission = Pick<Notifications.NotificationPermissionsStatus, 'granted' | 'canAskAgain'>;

/**
 * Whether the phone lets the app show notifications, checked again when the person comes back
 * from the phone's settings. `null` until known.
 */
export function useNotificationPermission() {
  const { session } = useAuthContext();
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
    await Promise.all([prepareReminderChannel(), prepareGroupChannel()]);
    const result = await Notifications.requestPermissionsAsync();
    setPermission(result);
    if (result.granted) syncPushToken(session?.user.id);
    return result.granted;
  }

  return { permission, requestPermission: request };
}
