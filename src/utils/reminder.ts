import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { toDateString } from '@/utils/date';

/** `hour` is 0 to 23. */
export type Reminder = { isOn: boolean; hour: number; minute: number };

const KEY = 'spendnest.reminder';
// The last day an expense was added on this phone, `YYYY-MM-DD`.
const LAST_ADDED_KEY = 'spendnest.last-expense-added';
const DEFAULT_REMINDER: Reminder = { isOn: false, hour: 20, minute: 0 };

const CHANNEL = 'reminders';
const ID_PREFIX = 'reminder-';
/** How many days are planned ahead. iOS keeps at most 64 notifications for an app. */
const DAYS_AHEAD = 30;

/** Android needs a channel before it can ask for permission or show anything. */
export async function prepareReminderChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Daily reminder',
    importance: AndroidImportance.DEFAULT,
  });
}

export async function getReminder(): Promise<Reminder> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    return saved ? { ...DEFAULT_REMINDER, ...JSON.parse(saved) } : DEFAULT_REMINDER;
  } catch {
    return DEFAULT_REMINDER;
  }
}

/**
 * Plans the coming reminders again. A notification can't check for expenses when it goes off, so
 * each day has its own, and today's is left out once an expense is added.
 */
async function plan() {
  const { isOn, hour, minute } = await getReminder();
  const planned = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    planned
      .filter(({ identifier }) => identifier.startsWith(ID_PREFIX))
      .map(({ identifier }) => Notifications.cancelScheduledNotificationAsync(identifier)),
  );
  if (!isOn) return;

  await prepareReminderChannel();
  const lastAdded = await AsyncStorage.getItem(LAST_ADDED_KEY);
  const now = new Date();
  for (let day = 0; day < DAYS_AHEAD; day++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, hour, minute);
    if (date <= now || toDateString(date) === lastAdded) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: `${ID_PREFIX}${toDateString(date)}`,
      content: {
        title: 'Anything to add today?',
        body: 'Note what you spent while you remember it.',
        data: { url: '/personal/add-expense' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: CHANNEL,
      },
    });
  }
}

// One at a time, so that two changes close together can't leave both sets planned.
let queue: Promise<void> = Promise.resolve();

/** Call when the app opens, to keep the reminders planned ahead. Never throws. */
export function planReminders() {
  queue = queue.then(plan).catch((error) => console.warn('Planning reminders failed', error));
  return queue;
}

export async function saveReminder(reminder: Reminder) {
  await AsyncStorage.setItem(KEY, JSON.stringify(reminder));
  await planReminders();
}

/** Call after adding an expense, personal or group: there is no need for a reminder today. */
export async function skipReminderToday() {
  await AsyncStorage.setItem(LAST_ADDED_KEY, toDateString(new Date())).catch(() => {});
  await planReminders();
}
