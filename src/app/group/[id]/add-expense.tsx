import { useLocalSearchParams } from 'expo-router';

import { GroupExpenseForm } from '@/components/group-expense-form';
import { ModalLoadState } from '@/components/modal-load-state';
import { useGroup } from '@/hooks/use-groups';

export default function AddGroupExpense() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { group, error, reload, userId } = useGroup(id);

  if (!group || !userId)
    return <ModalLoadState title="New expense" error={error} onRetry={reload} />;

  return <GroupExpenseForm title="New expense" group={group} userId={userId} />;
}
