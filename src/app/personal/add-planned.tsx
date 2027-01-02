import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';

import { ModalLoadState } from '@/components/modal-load-state';
import { PlannedForm, type PlannedDraft } from '@/components/planned-form';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { formatAmountInput } from '@/utils/amount';
import { parseDateString, toDateString } from '@/utils/date';
import { nextDueDate } from '@/utils/repeat-dates';

const TITLE = 'Upcoming payment';

export default function AddPlannedPayment() {
  // A personal expense to plan again, from its "Repeat this payment".
  const { expense: expenseId } = useLocalSearchParams<{ expense?: string }>();
  const store = usePersonalStore();
  const [draft, setDraft] = useState<PlannedDraft | null>(() =>
    expenseId
      ? null
      : { amount: '', title: '', merchant: '', date: new Date(), repeat: 'never', endDate: null },
  );
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!expenseId) return;
    const { data, error } = await store.getExpense(expenseId);
    setError(error?.message ?? (data ? null : 'This expense no longer exists.'));
    if (!data) return;
    const next = nextDueDate(
      { start_date: data.expense_date, repeat: 'monthly', end_date: null },
      toDateString(new Date()),
    );
    setDraft(
      // Kept once it is being changed.
      (draft) =>
        draft ?? {
          amount: formatAmountInput(data.amount),
          title: data.title ?? '',
          merchant: data.merchant ?? '',
          date: next ? parseDateString(next) : new Date(),
          categoryId: data.category_id,
          repeat: 'monthly',
          endDate: null,
        },
    );
  }, [store, expenseId]);
  useLoadOnFocus(load);

  if (!draft) return <ModalLoadState title={TITLE} error={error} onRetry={load} />;
  return <PlannedForm title={TITLE} initialDraft={draft} onSave={store.addPlannedPayment} />;
}
