import * as Notifications from 'expo-notifications';
import { useRouter, type Href } from 'expo-router';
import { useEffect } from 'react';

import { useDueReminderPlanner } from '@/hooks/use-due-reminders';
import { planReminders } from '@/utils/reminder';

// Also while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/**
 * Opens the screen a pressed notification is about, also when pressing it started the app, and
 * keeps the reminders planned. Use once, where the app's screens are ready.
 */
export function useNotificationLinks() {
  const router = useRouter();
  useDueReminderPlanner();
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    planReminders();
  }, []);

  useEffect(() => {
    const url = response?.notification.request.content.data?.url;
    if (typeof url !== 'string') return;
    // Otherwise it would open again the next time the app starts.
    Notifications.clearLastNotificationResponse();
    router.navigate(url as Href);
  }, [response, router]);
}
