import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { ModalLoadState } from '@/components/modal-load-state';
import { firstAfter, PlannedForm, type PlannedDraft } from '@/components/planned-form';
import { loadGroupExpense } from '@/hooks/use-group-expenses';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { formatAmountInput } from '@/utils/amount';
import type { PlannedFields } from '@/data/personal/types';
import { formatDayLabel, parseDateString } from '@/utils/date';
import { showDialog } from '@/utils/dialog';
import { formatCurrency } from '@/utils/format';
import { REPEAT_LABELS } from '@/utils/planned';

export default function AddPlannedPayment() {
  const router = useRouter();
  // An expense to plan again, from its "Repeat this payment", and its group if it is in one.
  const { expense: expenseId, group: groupId } = useLocalSearchParams<{
    expense?: string;
    group?: string;
  }>();
  const store = usePersonalStore();
  const [draft, setDraft] = useState<PlannedDraft | null>(() =>
    expenseId
      ? null
      : { amount: '', title: '', merchant: '', date: new Date(), repeat: 'never', endDate: null },
  );
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!expenseId) return;
    const { data, error } = await (groupId
      ? loadGroupExpense(expenseId)
      : store.getExpense(expenseId));
    setError(error?.message ?? (data ? null : 'This expense no longer exists.'));
    if (!data) return;
    const next = firstAfter(data.expense_date, 'monthly');
    setDraft(
      // Kept once it is being changed.
      (draft) =>
        draft ?? {
          amount: formatAmountInput(data.amount),
          title: data.title ?? '',
          merchant: data.merchant ?? '',
          date: next ? parseDateString(next) : new Date(),
          repeatOf: data.expense_date,
          categoryId: data.category_id,
          repeat: 'monthly',
          endDate: null,
        },
    );
  }, [store, expenseId, groupId]);
  useLoadOnFocus(load);

  /** The expense's own form is next, so this says what happened and where to find it. */
  function showSaved({ amount, repeat, due_date }: PlannedFields) {
    const how =
      repeat === 'never' ? 'is planned' : `will repeat ${REPEAT_LABELS[repeat].toLowerCase()}`;
    showDialog(
      `${formatCurrency(amount)} ${how}`,
      `It is due ${formatDayLabel(due_date)}, and is listed in Upcoming payments. It counts as spent once you mark it as paid there.`,
      [
        { text: 'Done', style: 'cancel' },
        { text: 'See upcoming', onPress: () => router.push('/personal/upcoming') },
      ],
      { picture: 'bird' },
    );
  }

  const title = expenseId ? 'Repeat payment' : 'Upcoming payment';
  if (!draft) return <ModalLoadState title={title} error={error} onRetry={load} />;
  return (
    <PlannedForm
      title={title}
      initialPlace={groupId}
      initialDraft={draft}
      onSave={store.addPlannedPayment}
      onSaved={expenseId ? showSaved : undefined}
    />
  );
}
