import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { CategoryExpenses } from '@/components/category-expenses';
import { ExpenseRow } from '@/components/expense-row';
import { useMonthlyExpenses } from '@/hooks/use-monthly-expenses';
import { getCurrentMonth } from '@/utils/date';
import { merchantKey } from '@/utils/merchant';

/** The user's own expenses at one merchant. */
export default function PersonalMerchantExpenses() {
  const {
    merchant,
    icon,
    month: openedMonth,
  } = useLocalSearchParams<{ merchant: string; icon: string; month?: string }>();
  const [month, setMonth] = useState(openedMonth ?? getCurrentMonth());
  const { expenses, error, reload } = useMonthlyExpenses(month);

  return (
    <CategoryExpenses
      category={{ name: merchant, icon }}
      month={month}
      onMonthChange={setMonth}
      expenses={
        expenses?.filter((expense) => merchantKey(expense.merchant) === merchantKey(merchant)) ??
        null
      }
      error={error}
      onRetry={reload}
      renderExpense={(expense) => <ExpenseRow expense={expense} showMerchant={false} />}
    />
  );
}
