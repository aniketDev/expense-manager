import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AddExpense } from '@/components/add-expense';
import { PERSONAL } from '@/components/add-to-row';
import { useBankMessages } from '@/hooks/use-bank-messages';
import { formatAmountInput } from '@/utils/amount';

export default function AddExpenseScreen() {
  // `from=groups` when opened from the Groups tab. `payment` is a message's ID, when changing a
  // payment found in it, with what was chosen for it (`place` is `PERSONAL` or a group's ID) and
  // the merchant's name as used before.
  const { from, payment, place, categoryName, categoryIcon, merchant } = useLocalSearchParams<{
    from?: string;
    payment?: string;
    place?: string;
    categoryName?: string;
    categoryIcon?: string;
    merchant?: string;
  }>();
  const { payments, recordAction } = useBankMessages();
  // Kept, as it is no longer among those to review once it is saved.
  const [found] = useState(() => payments.find(({ ids }) => payment && ids.includes(payment)));

  if (!found) return <AddExpense start={from === 'groups' ? 'groups' : PERSONAL} />;

  return (
    <AddExpense
      start={place ?? PERSONAL}
      initialDraft={{
        amount: formatAmountInput(Number(found.amount)),
        title: '',
        merchant: merchant ?? found.merchant,
        date: found.paidAt,
        category:
          categoryName && categoryIcon ? { name: categoryName, icon: categoryIcon } : undefined,
        isSuggested: true,
      }}
      onAdded={(expense) => recordAction({ payments: [found], added: [expense] })}
    />
  );
}
