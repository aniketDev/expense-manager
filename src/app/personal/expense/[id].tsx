import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { EditExpense } from '@/components/edit-expense';
import { ExpenseForm } from '@/components/expense-form';
import { ModalLoadState } from '@/components/modal-load-state';
import type { ExpenseFields } from '@/data/personal/types';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { formatAmountInput } from '@/utils/amount';
import { parseDateString } from '@/utils/date';
import { showDialog } from '@/utils/dialog';

export default function EditPersonalExpense() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const store = usePersonalStore();
  const [expense, setExpense] = useState<ExpenseFields | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await store.getExpense(id);

    if (data) setExpense(data);
    setError(error?.message ?? (data ? null : 'This expense no longer exists.'));
  }, [store, id]);

  useLoadOnFocus(load);

  async function deleteExpense(close: () => void) {
    const { error } = await store.deleteExpense(id);
    if (error) {
      showDialog('Could not delete expense', error.message);
      return;
    }
    close();
  }

  function confirmDelete(close: () => void) {
    showDialog('Delete this expense?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteExpense(close) },
    ]);
  }

  if (!expense) {
    return <ModalLoadState title="Edit expense" error={error} onRetry={load} />;
  }

  return (
    <EditExpense group={null} canMove onRemove={() => store.deleteExpense(id)}>
      {(addTo, draft) => (
        <ExpenseForm
          title="Edit expense"
          addTo={addTo}
          draft={draft}
          initialValues={{
            amount: formatAmountInput(expense.amount),
            categoryId: expense.category_id,
            title: expense.title ?? '',
            merchant: expense.merchant ?? '',
            date: parseDateString(expense.expense_date),
          }}
          onSave={(fields) => store.updateExpense(id, fields)}
          onRepeatLater={() =>
            router.push({ pathname: '/personal/add-planned', params: { expense: id } })
          }
          onDelete={confirmDelete}
        />
      )}
    </EditExpense>
  );
}
