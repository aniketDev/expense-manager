import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { CategoryExpenses } from '@/components/category-expenses';
import { GroupExpenseRow } from '@/components/group-expense-row';
import { ModalLoadState } from '@/components/modal-load-state';
import { useGroupActivity } from '@/hooks/use-group-expenses';
import { useGroup } from '@/hooks/use-groups';
import { getCurrentMonth } from '@/utils/date';
import { merchantKey } from '@/utils/merchant';

/** A group's expenses at one merchant. */
export default function GroupMerchantExpenses() {
  const {
    id,
    merchant,
    icon,
    month: openedMonth,
  } = useLocalSearchParams<{ id: string; merchant: string; icon: string; month?: string }>();
  const [month, setMonth] = useState(openedMonth ?? getCurrentMonth());
  const { group, error: groupError, reload: reloadGroup, userId } = useGroup(id);
  const { activity, error, reload } = useGroupActivity(id);

  if (!group) {
    return (
      <ModalLoadState title={merchant} error={groupError} onRetry={reloadGroup} backIcon="back" />
    );
  }

  return (
    <CategoryExpenses
      category={{ name: merchant, icon }}
      month={month}
      onMonthChange={setMonth}
      expenses={
        activity?.expenses.filter(
          (expense) =>
            merchantKey(expense.merchant) === merchantKey(merchant) &&
            expense.expense_date.startsWith(month.slice(0, 7)),
        ) ?? null
      }
      error={error}
      onRetry={reload}
      renderExpense={(expense) => (
        <GroupExpenseRow expense={expense} group={group} userId={userId} showMerchant={false} />
      )}
    />
  );
}
