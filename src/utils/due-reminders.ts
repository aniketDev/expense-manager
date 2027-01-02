import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import type { PlannedPayment } from '@/data/personal/types';
import { toDateString } from '@/utils/date';
import { formatCurrency } from '@/utils/format';
import { plannedName } from '@/utils/planned';
import { nextReminders } from '@/utils/repeat-dates';

/** Reminders of upcoming payments. `hour` is 0 to 23. */
export type DueReminders = { isOn: boolean; hour: number; minute: number; dayBefore: boolean };

const KEY = 'spendnest.due-reminders';
const DEFAULT: DueReminders = { isOn: true, hour: 9, minute: 0, dayBefore: false };

const CHANNEL = 'due-payments';
// Not the daily reminder's, which cancels everything that starts with its own.
const ID_PREFIX = 'due-';
/** iOS keeps at most 64 notifications for an app, and the daily reminder uses 30. */
const MAX_PLANNED = 30;

export async function getDueReminders(): Promise<DueReminders> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    return saved ? { ...DEFAULT, ...JSON.parse(saved) } : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

/** Plans the reminders for these payments, leaving those that are already right. */
async function plan(payments: PlannedPayment[]) {
  const settings = await getDueReminders();
  const wanted = new Map(
    (settings.isOn ? nextReminders(payments, settings, new Date(), MAX_PLANNED) : []).map(
      ({ payment, date, isDayBefore, at }) => {
        const name = plannedName(payment, payment.category);
        return [
          `${ID_PREFIX}${payment.id}-${date}-${toDateString(at)}-${settings.hour}-${settings.minute}`,
          {
            at,
            title: `${name} is due ${isDayBefore ? 'tomorrow' : 'today'}`,
            body: `${formatCurrency(payment.amount)}. Once it is paid, mark it in SpendNest.`,
          },
        ];
      },
    ),
  );

  const planned = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    planned
      .filter(({ identifier }) => identifier.startsWith(ID_PREFIX))
      .map(async ({ identifier, content }) => {
        const same = wanted.get(identifier);
        if (same && same.title === content.title && same.body === content.body) {
          wanted.delete(identifier);
        } else {
          await Notifications.cancelScheduledNotificationAsync(identifier);
        }
      }),
  );
  if (wanted.size === 0) return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Upcoming payments',
      importance: AndroidImportance.DEFAULT,
    });
  }
  for (const [identifier, { at, title, body }] of wanted) {
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: { title, body, data: { url: '/personal/upcoming' } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: at,
        channelId: CHANNEL,
      },
    });
  }
}

// What was planned for last, to plan again when the settings change.
let latest: PlannedPayment[] = [];
// One at a time, so that two changes close together can't leave both sets planned.
let queue: Promise<void> = Promise.resolve();

/** Call when the app opens and whenever the payments change. Never throws. */
export function planDueReminders(payments = latest) {
  latest = payments;
  queue = queue
    .then(() => plan(payments))
    .catch((error) => console.warn('Planning payment reminders failed', error));
  return queue;
}

export async function saveDueReminders(settings: DueReminders) {
  await AsyncStorage.setItem(KEY, JSON.stringify(settings));
  await planDueReminders();
}
