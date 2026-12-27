import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert } from 'react-native';

import { GroupExpenseDetails } from '@/components/group-expense-details';
import { GroupExpenseForm } from '@/components/group-expense-form';
import { ModalLoadState } from '@/components/modal-load-state';
import { useGroupExpense } from '@/hooks/use-group-expenses';
import { useGroup } from '@/hooks/use-groups';
import { supabase } from '@/utils/supabase';

/** The form for whoever added the expense and the group's creator; its details for everyone else. */
export default function GroupExpenseScreen() {
  const { id, expenseId } = useLocalSearchParams<{ id: string; expenseId: string }>();
  const router = useRouter();
  const group = useGroup(id);
  const { expense, error, reload } = useGroupExpense(expenseId);

  if (!group.group || !group.userId || !expense) {
    return (
      <ModalLoadState
        title="Expense"
        error={group.error ?? error}
        onRetry={() => {
          group.reload();
          reload();
        }}
      />
    );
  }
  if (expense.created_by !== group.userId && !group.isOwner) {
    return <GroupExpenseDetails expense={expense} group={group.group} userId={group.userId} />;
  }

  function handleDelete() {
    Alert.alert(
      `Delete ${expense!.title || expense!.category.name}?`,
      'Everyone’s balances change. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase.from('group_expenses').delete().eq('id', expenseId);
            if (error) {
              Alert.alert('Could not delete expense', error.message);
              return;
            }
            router.back();
          },
        },
      ],
    );
  }

  return (
    <GroupExpenseForm
      title="Edit expense"
      group={group.group}
      userId={group.userId}
      expense={expense}
      onDelete={handleDelete}
    />
  );
}
