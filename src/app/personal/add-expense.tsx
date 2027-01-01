import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AddExpense } from '@/components/add-expense';
import { PERSONAL } from '@/components/add-to-row';
import { useBankMessages } from '@/hooks/use-bank-messages';
import { useCategories } from '@/hooks/use-categories';
import { formatAmountInput } from '@/utils/amount';

export default function AddExpenseScreen() {
  // `from=groups` when opened from the Groups tab. `payment` is a message's ID, when changing a
  // payment found in it, with the category chosen and the merchant's name as used before.
  const { from, payment, categoryId, merchant } = useLocalSearchParams<{
    from?: string;
    payment?: string;
    categoryId?: string;
    merchant?: string;
  }>();
  const { payments, recordAction } = useBankMessages();
  const { categories } = useCategories();
  // Kept, as it is no longer among those to review once it is saved.
  const [found] = useState(() => payments.find(({ ids }) => payment && ids.includes(payment)));

  if (!found) return <AddExpense start={from === 'groups' ? 'groups' : PERSONAL} />;
  // The form reads these only once, so it needs the category from the start.
  if (!categories) return null;

  return (
    <AddExpense
      start={PERSONAL}
      initialDraft={{
        amount: formatAmountInput(Number(found.amount)),
        title: '',
        merchant: merchant ?? found.merchant,
        date: found.paidAt,
        category: categories.find(({ id }) => id === categoryId),
        isSuggested: true,
      }}
      onAdded={(expense) => recordAction({ payments: [found], added: [expense] })}
    />
  );
}
