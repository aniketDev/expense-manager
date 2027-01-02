import { useRouter } from 'expo-router';

import { usePlannedPayments } from '@/hooks/use-planned-payments';
import { formatDayLabel } from '@/utils/date';
import { findRepeat, REPEAT_LABELS, type RepeatableExpense } from '@/utils/planned';

/** A row on an expense's form, for planning it again or for what was planned before. */
export type RepeatLater = { label: string; onPress: () => void };

/** @param groupId `null` for a personal expense. */
export function useRepeatLater(
  expense: RepeatableExpense | null,
  groupId: string | null,
): RepeatLater | undefined {
  const router = useRouter();
  const { payments } = usePlannedPayments();
  if (!expense) return undefined;

  const planned = findRepeat(expense, groupId, payments ?? []);
  if (planned) {
    return {
      label: `Repeats ${REPEAT_LABELS[planned.repeat].toLowerCase()} · next ${formatDayLabel(planned.next_date)}`,
      onPress: () =>
        router.push({ pathname: '/personal/planned/[id]', params: { id: planned.id } }),
    };
  }
  return {
    label: 'Repeat this payment',
    onPress: () =>
      router.push({
        pathname: '/personal/add-planned',
        params: { expense: expense.id, ...(groupId && { group: groupId }) },
      }),
  };
}
