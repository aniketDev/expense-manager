import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { CategoryExpenses } from '@/components/category-expenses';
import { GroupExpenseRow } from '@/components/group-expense-row';
import { ModalLoadState } from '@/components/modal-load-state';
import { useGroupActivity, type GroupExpense } from '@/hooks/use-group-expenses';
import { useGroup } from '@/hooks/use-groups';
import { getCurrentMonth } from '@/utils/date';
import { myShareOf } from '@/utils/group-spending';
import { merchantKey } from '@/utils/merchant';

/** A group's expenses at one merchant. */
export default function GroupMerchantExpenses() {
  const {
    id,
    merchant,
    icon,
    month: openedMonth,
    mine,
  } = useLocalSearchParams<{
    id: string;
    merchant: string;
    icon: string;
    month?: string;
    mine?: string;
  }>();
  const [month, setMonth] = useState(openedMonth ?? getCurrentMonth());
  const { group, error: groupError, reload: reloadGroup, userId } = useGroup(id);
  const { activity, error, reload } = useGroupActivity(id);

  if (!group) {
    return (
      <ModalLoadState title={merchant} error={groupError} onRetry={reloadGroup} backIcon="back" />
    );
  }

  // Opened from everything the user spent, where only their own part counts.
  const shareOf = (expense: GroupExpense) => myShareOf(expense, group.members, userId);

  return (
    <CategoryExpenses
      category={{ name: merchant, icon }}
      month={month}
      onMonthChange={setMonth}
      expenses={
        activity?.expenses.filter(
          (expense) =>
            merchantKey(expense.merchant) === merchantKey(merchant) &&
            expense.expense_date.startsWith(month.slice(0, 7)) &&
            (!mine || shareOf(expense) > 0),
        ) ?? null
      }
      error={error}
      onRetry={reload}
      shareOf={mine ? shareOf : undefined}
      renderExpense={(expense) => (
        <GroupExpenseRow expense={expense} group={group} userId={userId} showMerchant={false} />
      )}
    />
  );
}
