import type { PersonalStore } from '@/data/personal/types';
import { addMonths, formatMonth } from '@/utils/date';
import { showDialog } from '@/utils/dialog';
import { formatCurrency } from '@/utils/format';
import { loadAll } from '@/utils/load-all';
import { supabase } from '@/utils/supabase';
import { fromPaise, toPaise } from '@/utils/split';

/**
 * Tells the user if a new expense just took its category, or the month as a whole, over budget.
 * Says nothing if a budget was already exceeded before, or if anything fails to load.
 */
export async function warnIfOverBudget(
  store: PersonalStore,
  expense: { amount: number; category_id: string; expense_date: string },
) {
  const month = `${expense.expense_date.slice(0, 7)}-01`;

  const { data: allBudgets } = await store.monthBudgets(month);
  const budgets = allBudgets?.filter(
    ({ category_id }) => !category_id || category_id === expense.category_id,
  );
  if (!budgets?.length) return;

  const { data: expenses } = await store.monthExpenses(month);
  if (!expenses) return;

  const messages = budgets.flatMap((budget) => {
    const inBudget = expenses.filter(
      ({ category }) => !budget.category_id || category.id === budget.category_id,
    );
    const spent = fromPaise(inBudget.reduce((sum, { amount }) => sum + toPaise(amount), 0));
    const wasUnder = spent - expense.amount <= budget.amount;
    if (spent <= budget.amount || !wasUnder) return [];

    const over = formatCurrency(spent - budget.amount);
    const limit = formatCurrency(budget.amount);
    // The new expense is in this category, so its name is in the list.
    const name = budget.category_id && inBudget[0]?.category.name;
    return name
      ? [`${name} is now ${over} over its ${limit} budget.`]
      : [`You are now ${over} over your overall ${limit} budget.`];
  });

  if (messages.length > 0) {
    showDialog(`Over budget for ${formatMonth(month)}`, messages.join('\n\n'));
  }
}

/**
 * Tells the user if a new group expense just took its category, or the group as a whole, over
 * budget: in the expense's month for a monthly group, or in total otherwise. Says nothing if a
 * budget was already exceeded before, or if anything fails to load.
 */
export async function warnIfGroupOverBudget(
  group: { id: string; budget_period: string; budget_amount: number | null },
  expense: { amount: number; category_id: string; expense_date: string },
) {
  const { data: category } = await supabase
    .from('group_categories')
    .select('name, budget_amount')
    .eq('id', expense.category_id)
    .maybeSingle();
  if (!category?.budget_amount && !group.budget_amount) return;

  const isMonthly = group.budget_period === 'monthly';
  const month = `${expense.expense_date.slice(0, 7)}-01`;
  const { data: expenses } = await loadAll((first, last) => {
    let query = supabase
      .from('group_expenses')
      .select('id, amount, category_id')
      .eq('group_id', group.id);
    if (isMonthly) {
      query = query.gte('expense_date', month).lt('expense_date', addMonths(month, 1));
    }
    return query.order('id').range(first, last);
  });
  if (!expenses) return;

  const budgets = [
    { name: category?.name, amount: category?.budget_amount, categoryId: expense.category_id },
    { name: null, amount: group.budget_amount, categoryId: null },
  ];
  const messages = budgets.flatMap(({ name, amount, categoryId }) => {
    if (!amount) return [];
    const spent = fromPaise(
      expenses
        .filter((row) => !categoryId || row.category_id === categoryId)
        .reduce((sum, row) => sum + toPaise(row.amount), 0),
    );
    const wasUnder = spent - expense.amount <= amount;
    if (spent <= amount || !wasUnder) return [];

    const over = formatCurrency(spent - amount);
    const limit = formatCurrency(amount);
    return name
      ? [`${name} is now ${over} over its ${limit} budget.`]
      : [`The group is now ${over} over its overall ${limit} budget.`];
  });

  if (messages.length > 0) {
    showDialog(
      isMonthly ? `Over budget for ${formatMonth(month)}` : 'Over budget',
      messages.join('\n\n'),
    );
  }
}
