import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { CategoryExpenses } from '@/components/category-expenses';
import { ExpenseRow } from '@/components/expense-row';
import { ModalLoadState } from '@/components/modal-load-state';
import { useBudgets } from '@/hooks/use-budgets';
import { useCategories } from '@/hooks/use-categories';
import { useMonthlyExpenses } from '@/hooks/use-monthly-expenses';
import { getCurrentMonth } from '@/utils/date';

/** The user's own expenses in one category. */
export default function PersonalCategoryExpenses() {
  const { category: categoryId, month: openedMonth } = useLocalSearchParams<{
    category: string;
    month?: string;
  }>();
  const router = useRouter();
  const [month, setMonth] = useState(openedMonth ?? getCurrentMonth());
  const { categories, error: categoriesError, reload: reloadCategories } = useCategories();
  const { expenses, error, reload } = useMonthlyExpenses(month);
  const { budgets } = useBudgets(month);

  const category = categories?.find(({ id }) => id === categoryId);
  if (!category) {
    return (
      <ModalLoadState
        title="Category"
        error={categories ? 'This category no longer exists.' : categoriesError}
        onRetry={reloadCategories}
        backIcon="back"
      />
    );
  }

  return (
    <CategoryExpenses
      category={category}
      month={month}
      onMonthChange={setMonth}
      expenses={expenses?.filter((expense) => expense.category.id === categoryId) ?? null}
      error={error}
      onRetry={reload}
      budget={budgets?.find((budget) => budget.category_id === categoryId)?.amount}
      onSetBudget={
        // Until they load, the link can't tell whether there is one to change.
        budgets
          ? () =>
              router.push({
                pathname: '/personal/set-budget',
                params: { month, category: categoryId },
              })
          : undefined
      }
      renderExpense={(expense) => <ExpenseRow expense={expense} showCategory={false} />}
    />
  );
}
