import { getCurrentMonth } from '@/utils/date';
import { formatCurrency } from '@/utils/format';
import { fromPaise, toPaise } from '@/utils/split';

type SpendingExpense = { amount: number; expense_date: string };

/** The expenses that count towards a budget: this month's for a monthly budget, otherwise all. */
function inPeriod<T extends SpendingExpense>(period: string, expenses: T[]) {
  const month = getCurrentMonth();
  return period === 'monthly' ? expenses.filter((e) => e.expense_date >= month) : expenses;
}

/** What a group has spent towards its budget. */
export function groupSpent(period: string, expenses: SpendingExpense[]) {
  return fromPaise(
    inPeriod(period, expenses).reduce((sum, { amount }) => sum + toPaise(amount), 0),
  );
}

/** What a group has spent in each category towards its budget, by category id. */
export function spentByCategory(
  period: string,
  expenses: (SpendingExpense & { category_id: string })[],
) {
  const paise = new Map<string, number>();
  for (const { category_id, amount } of inPeriod(period, expenses)) {
    paise.set(category_id, (paise.get(category_id) ?? 0) + toPaise(amount));
  }
  return new Map([...paise].map(([id, total]) => [id, fromPaise(total)]));
}

/** "₹3,270 spent this month", for a group's budget period. */
export const describeSpent = (period: string, spent: number) =>
  `${formatCurrency(spent)} spent${period === 'monthly' ? ' this month' : ''}`;

export const spentLabel = (period: string) =>
  period === 'monthly' ? 'Spent this month' : 'Spent in total';
