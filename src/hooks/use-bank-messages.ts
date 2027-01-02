import { createContext, useContext } from 'react';

import type { PlannedPayment } from '@/data/personal/types';
import type { FoundPayment } from '@/utils/bank-message';

/** What was done with one or more payments, kept while reviewing so that it can be undone. */
export type ReviewAction = {
  payments: FoundPayment[];
  /** The expenses added for them; none when they were skipped. */
  added: AddedExpense[];
};
export type AddedExpense = {
  id: string;
  amount: number;
  /** The group it went to, or `null` for a personal expense. */
  groupId: string | null;
  /** The upcoming payment it paid, as it was before. */
  bill?: PlannedPayment;
};

export type BankMessagesContextType = {
  /** False on iOS, and until the settings have been read. Show nothing about this then. */
  isAvailable: boolean;
  /** Whether it is on and the phone allows it. */
  isOn: boolean;
  /** Turned on, but the phone doesn't allow it. */
  isBlocked: boolean;
  /** The first day looked at; `null` if it has never been turned on. */
  since: string | null;
  isOfferClosed: boolean;
  closeOffer: () => void;
  /**
   * Asks the phone for access first. Gives how many payments wait for a review, or `null` if the
   * person refused.
   */
  turnOn: () => Promise<number | null>;
  turnOff: () => void;
  /** Payments waiting for a review, the earliest first. */
  payments: FoundPayment[];
  /** What was done since the review began, the latest last. */
  actions: ReviewAction[];
  startReview: () => void;
  recordAction: (action: ReviewAction) => void;
  /** Puts the last action's payments back for review. Delete its expenses first. */
  takeBackAction: () => void;
};

export const BankMessagesContext = createContext<BankMessagesContextType | null>(null);

/** Payments found in the phone's bank messages. */
export function useBankMessages() {
  const context = useContext(BankMessagesContext);
  if (!context) throw new Error('useBankMessages needs BankMessagesProvider');
  return context;
}
