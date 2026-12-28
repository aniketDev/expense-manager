import type { Theme } from '@/constants/theme';
import { formatCurrency } from '@/utils/format';

/** The `year` and `month` columns of `budgets`, for a `YYYY-MM-01` month. */
export function toBudgetPeriod(month: string) {
  return { year: Number(month.slice(0, 4)), month: Number(month.slice(5, 7)) };
}

/** `under` below 75% of the limit, `near` from there up to it, then `over`. */
export function getBudgetStatus(spent: number, limit: number) {
  if (spent > limit) return 'over';
  return spent >= limit * 0.75 ? 'near' : 'under';
}

/** For bars only, since text in these colours is hard to read; use `theme.error` for text. */
export function getBudgetBarColor(theme: Theme, spent: number, limit: number) {
  const status = getBudgetStatus(spent, limit);
  return status === 'over'
    ? theme.budgetOver
    : status === 'near'
      ? theme.budgetNear
      : theme.budgetUnder;
}

/** "₹700 left" or "₹50 over". */
export function describeBudget(spent: number, limit: number) {
  return spent > limit
    ? `${formatCurrency(spent - limit)} over`
    : `${formatCurrency(limit - spent)} left`;
}
