import { formatDayLabel, parseDateString } from '@/utils/date';
import { showDialog } from '@/utils/dialog';
import type { PlannedPayment } from '@/data/personal/types';
import { formatCurrency } from '@/utils/format';
import { merchantKey } from '@/utils/merchant';
import {
  amountDueIn,
  lastDueDate,
  paymentsLeft,
  type Repeat,
  type Schedule,
} from '@/utils/repeat-dates';
import { fromPaise, toPaise } from '@/utils/split';

export const REPEAT_LABELS: Record<Repeat, string> = {
  never: 'Once',
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

/** What to call a payment: its merchant, else its note, else its category. */
export const plannedName = (
  { merchant, title }: Pick<PlannedPayment, 'merchant' | 'title'>,
  category?: { name: string } | null,
) => merchant || title || category?.name || 'Payment';

/** Such as "Due today", "Was due Fri, 1 Jan" or "In 3 days · Tue, 5 Jan". */
export function describeDueDate(date: string, today: string) {
  const days = Math.round(
    (parseDateString(date).getTime() - parseDateString(today).getTime()) / 86_400_000,
  );
  if (days === 0) return 'Due today';
  if (days === -1) return 'Was due yesterday';
  if (days < 0) return `Was due ${formatDayLabel(date)}`;
  if (days === 1) return 'Tomorrow';
  return days <= 7 ? `In ${days} days · ${formatDayLabel(date)}` : formatDayLabel(date);
}

const EVERY: Record<Repeat, string> = {
  never: 'Once',
  weekly: 'Every week',
  monthly: 'Every month',
  yearly: 'Every year',
};

/** What a schedule comes to, such as "12 payments, ₹780 in all. The last is due Sun, 2 Jan 2028." */
export function describeSchedule(schedule: Schedule, amount: number) {
  const first = formatDayLabel(schedule.next_date);
  if (schedule.repeat === 'never') return `Due once, ${first}.`;
  const count = paymentsLeft(schedule);
  if (count === null) return `${EVERY[schedule.repeat]} from ${first}, until you delete it.`;
  if (count <= 1) return `1 payment, due ${first}.`;
  const total = amount ? `, ${formatCurrency(fromPaise(toPaise(amount) * count))} in all` : '';
  return `${count} payments from ${first}${total}. The last is due ${formatDayLabel(lastDueDate(schedule, count))}.`;
}

export type RepeatableExpense = {
  id: string;
  amount: number;
  title: string | null;
  merchant: string | null;
  category_id: string;
};

/**
 * The repeating payment an expense was planned as: the same merchant or note and category, in the
 * same place. Without either name, the amount has to be the same too.
 */
export function findRepeat(
  expense: RepeatableExpense,
  groupId: string | null,
  payments: PlannedPayment[],
) {
  const name = merchantKey(expense.merchant) || merchantKey(expense.title);
  return payments.find(
    (payment) =>
      payment.repeat !== 'never' &&
      payment.group_id === groupId &&
      (groupId ? payment.group_category_id : payment.category?.id) === expense.category_id &&
      (merchantKey(payment.merchant) || merchantKey(payment.title)) === name &&
      (!!name || payment.amount === expense.amount),
  );
}

/** What is still due in `month` (`YYYY-MM-01`) without groups, which have their own budgets. */
export const personalDueIn = (payments: PlannedPayment[] | null, month: string) =>
  amountDueIn(payments?.filter(({ group_id }) => !group_id) ?? [], month);

/** Says that an expense was saved in a group, but the payment couldn't be marked as paid. */
export const showStillDue = (error: string) =>
  showDialog(
    'Saved, but still listed as due',
    `The expense was added to the group. Skip this payment in Upcoming, so that you don’t add it twice.\n\n${error}`,
  );
