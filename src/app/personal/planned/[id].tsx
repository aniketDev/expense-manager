import { useLocalSearchParams } from 'expo-router';

import { PERSONAL } from '@/components/add-to-row';
import { ModalLoadState } from '@/components/modal-load-state';
import { PlannedForm } from '@/components/planned-form';
import { usePersonalStore } from '@/hooks/use-personal-store';
import { usePlannedPayment } from '@/hooks/use-planned-payment';
import { formatAmountInput } from '@/utils/amount';
import { parseDateString } from '@/utils/date';
import { showDialog } from '@/utils/dialog';

const TITLE = 'Edit payment';

export default function EditPlannedPayment() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = usePersonalStore();
  const { payment, error, reload } = usePlannedPayment(id);

  if (!payment) return <ModalLoadState title={TITLE} error={error} onRetry={reload} />;

  async function deletePayment(close: () => void) {
    const { error } = await store.deletePlannedPayment(id);
    if (error) {
      showDialog('Could not delete payment', error.message);
      return;
    }
    close();
  }

  return (
    <PlannedForm
      title={TITLE}
      initialPlace={payment.group_id ?? PERSONAL}
      initialDraft={{
        amount: formatAmountInput(payment.amount),
        title: payment.title ?? '',
        merchant: payment.merchant ?? '',
        date: parseDateString(payment.next_date),
        category: payment.category ?? undefined,
        categoryId: payment.group_category_id ?? payment.category?.id,
        repeat: payment.repeat,
        endDate: payment.end_date ? parseDateString(payment.end_date) : null,
      }}
      onSave={(fields) => store.updatePlannedPayment(id, fields)}
      onDelete={(close) =>
        showDialog(
          'Delete this payment?',
          payment.repeat === 'never'
            ? 'It will no longer be listed.'
            : 'All its future dates go too. Expenses you already added stay.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => deletePayment(close) },
          ],
        )
      }
    />
  );
}
