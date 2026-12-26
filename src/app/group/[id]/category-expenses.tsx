import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { CategoryExpenses } from '@/components/category-expenses';
import { GroupExpenseRow } from '@/components/group-expense-row';
import { ModalLoadState } from '@/components/modal-load-state';
import { useGroupCategories } from '@/hooks/use-group-categories';
import { useGroupActivity } from '@/hooks/use-group-expenses';
import { useGroup } from '@/hooks/use-groups';
import { getCurrentMonth } from '@/utils/date';

/** A group's expenses in one of its categories. */
export default function GroupCategoryExpenses() {
  const {
    id,
    category: categoryId,
    month: openedMonth,
  } = useLocalSearchParams<{ id: string; category: string; month?: string }>();
  const [month, setMonth] = useState(openedMonth ?? getCurrentMonth());
  const { group, error: groupError, reload: reloadGroup, userId } = useGroup(id);
  const { categories, error: categoriesError, reload: reloadCategories } = useGroupCategories(id);
  const { activity, error, reload } = useGroupActivity(id);

  const category = categories?.find((category) => category.id === categoryId);
  if (!group || !category) {
    return (
      <ModalLoadState
        title="Category"
        error={
          groupError ??
          (group && categories ? 'This category no longer exists.' : null) ??
          categoriesError
        }
        onRetry={() => {
          reloadGroup();
          reloadCategories();
        }}
        backIcon="back"
      />
    );
  }

  // A group keeps only its current budgets, and those for a whole trip don't fit one month.
  const hasBudget = group.budget_period === 'monthly' && month === getCurrentMonth();

  return (
    <CategoryExpenses
      category={category}
      month={month}
      onMonthChange={setMonth}
      expenses={
        activity?.expenses.filter(
          ({ category_id, expense_date }) =>
            category_id === categoryId && expense_date.startsWith(month.slice(0, 7)),
        ) ?? null
      }
      error={error}
      onRetry={reload}
      budget={(hasBudget && category.budget_amount) || undefined}
      renderExpense={(expense) => (
        <GroupExpenseRow expense={expense} group={group} userId={userId} isBrief />
      )}
    />
  );
}
