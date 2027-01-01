import type { ReviewAction } from '@/hooks/use-bank-messages';
import { formatCurrency } from '@/utils/format';
import { fromPaise, toPaise } from '@/utils/split';

/** What amounts add up to. */
export const sumPayments = (payments: { amount: string | number }[]) =>
  fromPaise(payments.reduce((sum, { amount }) => sum + toPaise(Number(amount)), 0));

export const countPayments = (count: number) => `${count} ${count === 1 ? 'payment' : 'payments'}`;

/** What a review came to, such as "You added 4 expenses, ₹2,048 in all, and skipped 1." */
export function describeReview(actions: ReviewAction[]) {
  const added = actions.flatMap((action) => action.added);
  const skipped = actions.reduce(
    (sum, { payments, added }) => sum + (added.length > 0 ? 0 : payments.length),
    0,
  );
  if (added.length === 0) {
    return skipped > 0
      ? `You skipped ${countPayments(skipped)}.`
      : 'There are no payments to review.';
  }
  const total = formatCurrency(sumPayments(added));
  const expenses =
    added.length === 1 ? `1 expense, ${total}` : `${added.length} expenses, ${total} in all`;
  return skipped > 0 ? `You added ${expenses}, and skipped ${skipped}.` : `You added ${expenses}.`;
}
