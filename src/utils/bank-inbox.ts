import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';
import { PermissionsAndroid, Platform } from 'react-native';

import { findPayment, joinSamePayments, type FoundPayment } from '@/utils/bank-message';
import { toDateString } from '@/utils/date';

/*
 * Reads bank messages from the phone's inbox, on Android only. Their text stays in memory and only
 * while payments are found in it: what is saved here is settings and the IDs of messages already
 * reviewed. Nothing in this file may save, log or send a message; a test checks part of that.
 */

type NativeMessage = { id: string; sender: string; body: string; receivedAt: number };

/** Missing on iOS, and in builds of the app from before this feature. */
const inbox =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<{ read(since: number): Promise<NativeMessage[]> }>('BankMessages')
    : null;

export const CAN_READ_MESSAGES = inbox !== null;

export type BankSettings = {
  /** Whether the person wants this. The phone may still be blocking it. */
  isOn: boolean;
  /** The first day looked at, `YYYY-MM-DD`; `null` until it has been turned on once. */
  since: string | null;
  isOfferClosed: boolean;
  /** IDs of messages already reviewed. */
  handled: string[];
};

const KEY = 'spendnest.bank-messages';
export const DEFAULT_BANK_SETTINGS: BankSettings = {
  isOn: false,
  since: null,
  isOfferClosed: false,
  handled: [],
};
/** Older messages are left alone, so that opening the app stays quick. */
const DAYS_BACK = 90;

/** The first day looked at now: when it was turned on, or 90 days ago. */
export function getFirstDay(since: string) {
  const now = new Date();
  const limit = toDateString(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - DAYS_BACK),
  );
  return since > limit ? since : limit;
}

export async function getBankSettings(): Promise<BankSettings> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    return saved ? { ...DEFAULT_BANK_SETTINGS, ...JSON.parse(saved) } : DEFAULT_BANK_SETTINGS;
  } catch {
    return DEFAULT_BANK_SETTINGS;
  }
}

// One after another, so that an older copy can't be saved last.
let saving: Promise<void> = Promise.resolve();

/** Never throws: at worst a payment is shown for review again, with a note that it was added. */
export function saveBankSettings(settings: BankSettings) {
  saving = saving.then(() => AsyncStorage.setItem(KEY, JSON.stringify(settings))).catch(() => {});
}

export const hasMessageAccess = () =>
  PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_SMS);

/** Asks for access. `blocked` means Android won't show its question, only its settings can help. */
export async function askMessageAccess(): Promise<'granted' | 'denied' | 'blocked'> {
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_SMS);
  return result === 'never_ask_again' ? 'blocked' : result;
}

// What was found before, so that only new messages are looked through.
const checked = new Map<string, FoundPayment | null>();
/** How many messages are looked through before the screen gets a turn. */
const BATCH = 40;

/** The payments in messages received since a day, the earliest first. */
export async function readPayments(firstDay: string): Promise<FoundPayment[]> {
  if (!inbox) return [];
  const [year, month, day] = firstDay.split('-').map(Number);
  const messages = await inbox.read(new Date(year, month - 1, day).getTime());

  const payments: FoundPayment[] = [];
  let count = 0;
  for (const { id, sender, body, receivedAt } of messages) {
    let payment = checked.get(id);
    if (payment === undefined) {
      if (++count % BATCH === 0) await new Promise((resolve) => setTimeout(resolve, 0));
      const message = { sender, body, receivedAt: new Date(receivedAt) };
      const found = findPayment(message);
      payment = found && { ...message, ...found, ids: [id] };
      checked.set(id, payment);
    }
    if (payment) payments.push(payment);
  }
  return joinSamePayments(payments);
}

/** Drops message text from memory, for when this is turned off. */
export const forgetMessages = () => checked.clear();

/** When a message arrived, which is the end of its ID. */
const arrivedAt = (id: string) => Number(id.slice(id.lastIndexOf('-') + 1));

/** Leaves out IDs of messages too old to be looked at again. */
export function dropOldIds(ids: string[]) {
  const limit = Date.now() - (DAYS_BACK + 2) * 24 * 60 * 60 * 1000;
  return ids.filter((id) => arrivedAt(id) > limit);
}
