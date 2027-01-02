import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AddExpense } from '@/components/add-expense';
import { PERSONAL } from '@/components/add-to-row';
import { ModalLoadState } from '@/components/modal-load-state';
import { useBankMessages } from '@/hooks/use-bank-messages';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { usePlannedPayment } from '@/hooks/use-planned-payment';
import { formatAmountInput } from '@/utils/amount';
import { showStillDue } from '@/utils/planned';

export default function AddExpenseScreen() {
  // `from=groups` when opened from the Groups tab. `payment` is a message's ID, when changing a
  // payment found in it, with what was chosen for it (`place` is `PERSONAL` or a group's ID) and
  // the merchant's name as used before.
  // `bill` is the upcoming payment it pays, due on `billDate`.
  const { from, payment, place, categoryName, categoryIcon, merchant, bill, billDate } =
    useLocalSearchParams<{
      from?: string;
      payment?: string;
      place?: string;
      categoryName?: string;
      categoryIcon?: string;
      merchant?: string;
      bill?: string;
      billDate?: string;
    }>();
  const { payments, recordAction } = useBankMessages();
  // Kept, as it is no longer among those to review once it is saved.
  const [found] = useState(() => payments.find(({ ids }) => payment && ids.includes(payment)));

  const store = usePersonalStore();
  const planned = usePlannedPayment(bill ?? null);

  if (!found) return <AddExpense start={from === 'groups' ? 'groups' : PERSONAL} />;

  if (bill && !planned.payment) {
    return <ModalLoadState title="New expense" error={planned.error} onRetry={planned.reload} />;
  }
  const paidBill = planned.payment ?? undefined;

  return (
    <AddExpense
      start={place ?? PERSONAL}
      initialDraft={{
        amount: formatAmountInput(Number(found.amount)),
        title: paidBill?.title ?? '',
        merchant: paidBill?.merchant ?? merchant ?? found.merchant,
        date: found.paidAt,
        category:
          categoryName && categoryIcon ? { name: categoryName, icon: categoryIcon } : undefined,
        isSuggested: true,
      }}
      savePersonal={
        bill && billDate ? (fields) => store.payPlannedPayment(bill, billDate, fields) : undefined
      }
      onAdded={async (expense) => {
        recordAction({ payments: [found], added: [{ ...expense, bill: paidBill }] });
        // A personal one was marked as paid in the same step as it was saved.
        if (!expense.groupId || !bill || !billDate) return;
        const { error } = await store.finishDueDate(bill, billDate);
        if (error) showStillDue(error.message);
      }}
    />
  );
}
