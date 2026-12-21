import type { Theme } from '@/constants/theme';
import { formatCurrency } from '@/utils/format';

/** The `year` and `month` columns of `budgets`, for a `YYYY-MM-01` month. */
export function toBudgetPeriod(month: string) {
  return { year: Number(month.slice(0, 4)), month: Number(month.slice(5, 7)) };
}

/** Matches the unique rule on `budgets`, for upserts. */
export const BUDGET_CONFLICT_COLUMNS = 'user_id,category_id,period,year,month';

/** Green under 75%, amber from 75% up to the limit, red over it. */
export function getBudgetStatus(spent: number, limit: number) {
  if (spent > limit) return 'over';
  return spent >= limit * 0.75 ? 'near' : 'under';
}

export function getBudgetColor(theme: Theme, spent: number, limit: number) {
  const status = getBudgetStatus(spent, limit);
  return status === 'over' ? theme.error : status === 'near' ? theme.warning : theme.secondary;
}

/** "₹700.00 left" or "₹50.00 over". */
export function describeBudget(spent: number, limit: number) {
  return spent > limit
    ? `${formatCurrency(spent - limit)} over`
    : `${formatCurrency(limit - spent)} left`;
}
