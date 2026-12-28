import { useLocalSearchParams } from 'expo-router';

import { AddExpense } from '@/components/add-expense';

export default function AddGroupExpense() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <AddExpense start={id} />;
}
