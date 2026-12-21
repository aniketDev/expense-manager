import { Alert } from 'react-native';

import { addMonths, formatMonth } from '@/utils/date';
import { formatCurrency } from '@/utils/format';
import { supabase } from '@/utils/supabase';
import { toBudgetPeriod } from '@/utils/budget';

/**
 * Tells the user if a new expense just took its category, or the month as a whole, over budget.
 * Says nothing if a budget was already exceeded before, or if anything fails to load.
 */
export async function warnIfOverBudget(
  userId: string,
  expense: { amount: number; category_id: string; expense_date: string },
) {
  const month = `${expense.expense_date.slice(0, 7)}-01`;

  const { data: budgets } = await supabase
    .from('budgets')
    .select('category_id, amount, category:categories(name)')
    .eq('user_id', userId)
    .eq('period', 'monthly')
    .match(toBudgetPeriod(month))
    .or(`category_id.is.null,category_id.eq.${expense.category_id}`);
  if (!budgets?.length) return;

  const { data: expenses } = await supabase
    .from('expenses')
    .select('amount, category_id')
    .eq('user_id', userId)
    .gte('expense_date', month)
    .lt('expense_date', addMonths(month, 1));
  if (!expenses) return;

  const messages = budgets.flatMap((budget) => {
    const spent = expenses
      .filter(({ category_id }) => !budget.category_id || category_id === budget.category_id)
      .reduce((sum, { amount }) => sum + amount, 0);
    const wasUnder = spent - expense.amount <= budget.amount;
    if (spent <= budget.amount || !wasUnder) return [];

    const over = formatCurrency(spent - budget.amount);
    const limit = formatCurrency(budget.amount);
    return budget.category
      ? [`${budget.category.name} is now ${over} over its ${limit} budget.`]
      : [`You are now ${over} over your overall ${limit} budget.`];
  });

  if (messages.length > 0) {
    Alert.alert(`Over budget for ${formatMonth(month)}`, messages.join('\n\n'));
  }
}
