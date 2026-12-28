import { useLocalSearchParams } from 'expo-router';

import { AddExpense } from '@/components/add-expense';
import { PERSONAL } from '@/components/add-to-row';

export default function AddExpenseScreen() {
  // `from=groups` when opened from the Groups tab.
  const { from } = useLocalSearchParams<{ from?: string }>();

  return <AddExpense start={from === 'groups' ? 'groups' : PERSONAL} />;
}
