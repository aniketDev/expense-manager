import { useLocalSearchParams } from 'expo-router';

import { EditExpense } from '@/components/edit-expense';
import { GroupExpenseDetails } from '@/components/group-expense-details';
import { GroupExpenseForm } from '@/components/group-expense-form';
import { ModalLoadState } from '@/components/modal-load-state';
import { useGroupExpense } from '@/hooks/use-group-expenses';
import { useGroup } from '@/hooks/use-groups';
import { useRepeatLater } from '@/hooks/use-repeat-later';
import { showDialog } from '@/utils/dialog';
import { describeExpense } from '@/utils/merchant';
import { supabase } from '@/utils/supabase';

/** The form for whoever added the expense and the group's creator; its details for everyone else. */
export default function GroupExpenseScreen() {
  const { id, expenseId } = useLocalSearchParams<{ id: string; expenseId: string }>();
  const group = useGroup(id);
  const { expense, error, reload } = useGroupExpense(expenseId);
  const repeatLater = useRepeatLater(expense, id);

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

  const { group: itsGroup, userId } = group;
  const payer = itsGroup.members.find(({ id }) => id === expense.paid_by);
  const remove = () => supabase.from('group_expenses').delete().eq('id', expenseId);

  function handleDelete(close: () => void) {
    showDialog(
      `Delete ${describeExpense(expense!).name}?`,
      'Everyone’s balances change. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { error } = await remove();
            if (error) {
              showDialog('Could not delete expense', error.message);
              return;
            }
            close();
          },
        },
      ],
    );
  }

  return (
    <EditExpense
      group={itsGroup}
      // Only your own spending can leave the group: the group's creator can edit other people's.
      canMove={expense.created_by === userId && payer?.user_id === userId}
      onRemove={remove}
    >
      {(addTo, draft) => (
        <GroupExpenseForm
          title="Edit expense"
          group={itsGroup}
          userId={userId}
          expense={expense}
          addTo={addTo}
          draft={draft}
          repeatLater={repeatLater}
          onDelete={handleDelete}
        />
      )}
    </EditExpense>
  );
}
