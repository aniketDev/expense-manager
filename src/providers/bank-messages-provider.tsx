import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { BankMessagesContext, type ReviewAction } from '@/hooks/use-bank-messages';
import {
  askMessageAccess,
  CAN_READ_MESSAGES,
  DEFAULT_BANK_SETTINGS,
  dropOldIds,
  forgetMessages,
  getBankSettings,
  getFirstDay,
  hasMessageAccess,
  readPayments,
  saveBankSettings,
  type BankSettings,
} from '@/utils/bank-inbox';
import type { FoundPayment } from '@/utils/bank-message';
import { getCurrentMonth } from '@/utils/date';

/** A message that arrives after its payment was reviewed needs no review of its own. */
function withoutHandled(payments: FoundPayment[], handled: string[]) {
  const ids = new Set(handled);
  return payments.filter((payment) => !payment.ids.some((id) => ids.has(id)));
}

/**
 * Looks for payments in the phone's bank messages when the app opens or is returned to, if the
 * person turned that on. Message text is only ever held in memory here, never saved or sent.
 */
export function BankMessagesProvider({ children }: { children: ReactNode }) {
  // `null` until they are read.
  const [settings, setSettings] = useState<BankSettings | null>(null);
  const [hasAccess, setHasAccess] = useState(false);
  const [found, setFound] = useState<FoundPayment[]>([]);
  const [actions, setActions] = useState<ReviewAction[]>([]);
  // The same as `settings`, for changes that follow each other before the next render.
  const latest = useRef(DEFAULT_BANK_SETTINGS);
  const latestScan = useRef(0);

  const scan = useCallback(async () => {
    const request = ++latestScan.current;
    const { isOn, since } = latest.current;
    const canRead = await hasMessageAccess();
    const payments = isOn && since && canRead ? await readPayments(getFirstDay(since)) : [];
    // Something newer has started, or it was turned off meanwhile.
    if (request !== latestScan.current) return;
    setHasAccess(canRead);
    setFound(payments);
    return payments;
  }, []);

  useEffect(() => {
    if (!CAN_READ_MESSAGES) return;
    // If the inbox can't be read now, what was found before stays until the next time.
    const tryScan = () => scan().catch(() => {});
    getBankSettings().then(async (saved) => {
      latest.current = saved;
      await tryScan();
      setSettings(saved);
    });
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') tryScan();
    });
    return () => subscription.remove();
  }, [scan]);

  function change(changes: Partial<BankSettings>) {
    const next = { ...latest.current, ...changes };
    latest.current = next;
    setSettings(next);
    saveBankSettings(next);
  }

  async function turnOn() {
    const answer = await askMessageAccess();
    if (answer === 'denied') return null;
    // Kept on when blocked, so that it starts once access is allowed in the phone's settings.
    change({ isOn: true, since: getCurrentMonth(), isOfferClosed: true });
    const payments = await scan().catch(() => undefined);
    return payments ? withoutHandled(payments, latest.current.handled).length : 0;
  }

  function turnOff() {
    change({ isOn: false });
    latestScan.current++;
    setFound([]);
    setActions([]);
    forgetMessages();
  }

  const startReview = useCallback(() => setActions([]), []);

  function recordAction(action: ReviewAction) {
    const ids = action.payments.flatMap(({ ids }) => ids);
    change({ handled: [...dropOldIds(latest.current.handled), ...ids] });
    setActions((actions) => [...actions, action]);
  }

  function takeBackAction() {
    const ids = new Set(actions.at(-1)?.payments.flatMap(({ ids }) => ids));
    change({ handled: latest.current.handled.filter((id) => !ids.has(id)) });
    setActions((actions) => actions.slice(0, -1));
  }

  const isOn = !!settings?.isOn;

  return (
    <BankMessagesContext
      value={{
        isAvailable: settings !== null,
        isOn: isOn && hasAccess,
        isBlocked: isOn && !hasAccess,
        since: settings?.since ?? null,
        isOfferClosed: !!settings?.isOfferClosed,
        closeOffer: () => change({ isOfferClosed: true }),
        turnOn,
        turnOff,
        payments: withoutHandled(found, settings?.handled ?? []),
        actions,
        startReview,
        recordAction,
        takeBackAction,
      }}
    >
      {children}
    </BankMessagesContext>
  );
}
