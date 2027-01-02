import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { CategoryExpenses } from '@/components/category-expenses';
import { GroupExpenseRow } from '@/components/group-expense-row';
import { ModalLoadState } from '@/components/modal-load-state';
import { useGroupCategories } from '@/hooks/use-group-categories';
import { useGroupActivity, type GroupExpense } from '@/hooks/use-group-expenses';
import { useGroup } from '@/hooks/use-groups';
import { getCurrentMonth } from '@/utils/date';
import { myShareOf } from '@/utils/group-spending';

/** A group's expenses in one of its categories. */
export default function GroupCategoryExpenses() {
  const {
    id,
    category: categoryId,
    month: openedMonth,
    mine,
  } = useLocalSearchParams<{ id: string; category: string; month?: string; mine?: string }>();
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

  // Opened from everything the user spent, where only their own part counts.
  const shareOf = (expense: GroupExpense) => myShareOf(expense, group.members, userId);

  return (
    <CategoryExpenses
      category={category}
      month={month}
      onMonthChange={setMonth}
      expenses={
        activity?.expenses.filter(
          (expense) =>
            expense.category_id === categoryId &&
            expense.expense_date.startsWith(month.slice(0, 7)) &&
            (!mine || shareOf(expense) > 0),
        ) ?? null
      }
      error={error}
      onRetry={reload}
      budget={(hasBudget && !mine && category.budget_amount) || undefined}
      shareOf={mine ? shareOf : undefined}
      renderExpense={(expense) => (
        <GroupExpenseRow expense={expense} group={group} userId={userId} />
      )}
    />
  );
}
