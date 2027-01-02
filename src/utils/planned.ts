import { formatDayLabel, parseDateString } from '@/utils/date';
import type { PlannedPayment } from '@/data/personal/types';
import { amountDueIn, type Repeat } from '@/utils/repeat-dates';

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

/** What is still due in `month` (`YYYY-MM-01`) without groups, which have their own budgets. */
export const personalDueIn = (payments: PlannedPayment[] | null, month: string) =>
  amountDueIn(payments?.filter(({ group_id }) => !group_id) ?? [], month);
