import { useLocalSearchParams } from 'expo-router';

import { AddExpense } from '@/components/add-expense';
import { PERSONAL } from '@/components/add-to-row';
import { ModalLoadState } from '@/components/modal-load-state';
import { useGroups } from '@/hooks/use-groups';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { usePlannedPayment } from '@/hooks/use-planned-payment';
import { formatAmountInput } from '@/utils/amount';
import { parseDateString } from '@/utils/date';
import { showDialog } from '@/utils/dialog';

const TITLE = 'Mark as paid';

/** The form for a new expense, filled in from a payment that was due on `date`. */
export default function PayPlannedPayment() {
  const { id, date } = useLocalSearchParams<{ id: string; date: string }>();
  const store = usePersonalStore();
  const { payment, error, reload } = usePlannedPayment(id);
  const { groups, error: groupsError } = useGroups();

  // The groups say whether the user is still in this one.
  if (!payment || (payment.group_id && !groups && !groupsError)) {
    return <ModalLoadState title={TITLE} error={payment ? null : error} onRetry={reload} />;
  }

  const isGroupGone = !!groups && !groups.some((group) => group.id === payment.group_id);
  const dueDate = parseDateString(date);
  const now = new Date();

  return (
    <AddExpense
      title={TITLE}
      start={payment.group_id && !isGroupGone ? payment.group_id : PERSONAL}
      initialDraft={{
        amount: formatAmountInput(payment.amount),
        title: payment.title ?? '',
        merchant: payment.merchant ?? '',
        // Paid early, it was paid today.
        date: dueDate < now ? dueDate : now,
        category: payment.category ?? undefined,
        categoryId: payment.group_category_id ?? payment.category?.id,
        isSuggested: true,
      }}
      savePersonal={(fields) => store.payPlannedPayment(id, date, fields)}
      onAdded={async ({ groupId }) => {
        // A personal one moved on in the same step as it was saved.
        if (!groupId) return;
        const { error } = await store.finishDueDate(id, date);
        if (error) {
          showDialog(
            'Saved, but still listed as due',
            `The expense was added to the group. Skip this payment in Upcoming, so that you don’t add it twice.\n\n${error.message}`,
          );
        }
      }}
    />
  );
}
