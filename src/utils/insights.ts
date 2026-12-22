import type { Category } from '@/hooks/use-categories';
import { addMonths, formatMonth } from '@/utils/date';
import { formatCurrency } from '@/utils/format';

type Entry = { amount: number; expense_date: string; category: Category; paid_by?: string };

/** Total spent in each month, oldest first, including months with nothing spent. */
export function totalsByMonth(entries: Entry[], lastMonth: string, count: number) {
  const months = Array.from({ length: count }, (_, i) => addMonths(lastMonth, i + 1 - count));
  const totals = new Map(months.map((month) => [month, 0]));
  for (const { amount, expense_date } of entries) {
    const month = `${expense_date.slice(0, 7)}-01`;
    if (totals.has(month)) totals.set(month, totals.get(month)! + amount);
  }
  return months.map((month) => ({ month, total: totals.get(month)! }));
}

/** Each category's spending in `month`, largest first, with its share of the month's total. */
export function categoryBreakdown(entries: Entry[], month: string) {
  const byCategory = new Map<string, { category: Category; total: number }>();
  let total = 0;
  for (const { amount, expense_date, category } of entries) {
    if (!expense_date.startsWith(month.slice(0, 7))) continue;
    total += amount;
    const row = byCategory.get(category.id) ?? { category, total: 0 };
    row.total += amount;
    byCategory.set(category.id, row);
  }
  return [...byCategory.values()]
    .sort((a, b) => b.total - a.total || a.category.name.localeCompare(b.category.name))
    .map((row) => ({ ...row, share: total > 0 ? row.total / total : 0 }));
}

/** How much each member paid in `month`, largest first, with their share of the month's total. */
export function paidByBreakdown(entries: Entry[], month: string) {
  const byMember = new Map<string, number>();
  let total = 0;
  for (const { amount, expense_date, paid_by } of entries) {
    if (!paid_by || !expense_date.startsWith(month.slice(0, 7))) continue;
    total += amount;
    byMember.set(paid_by, (byMember.get(paid_by) ?? 0) + amount);
  }
  return [...byMember]
    .map(([memberId, paid]) => ({ memberId, total: paid, share: total > 0 ? paid / total : 0 }))
    .sort((a, b) => b.total - a.total);
}

/** "₹100.00 more than November 2026 (25%)", or how it compares otherwise. */
export function compareWithPreviousMonth(total: number, previous: number, month: string) {
  const previousName = formatMonth(addMonths(month, -1));
  const difference = Math.round((total - previous) * 100) / 100;
  if (total === 0 && previous === 0) return `Nothing was spent in ${previousName} either`;
  if (difference === 0) return `The same as ${previousName}`;
  if (previous === 0) return `Nothing was spent in ${previousName}`;

  const percent = Math.round((Math.abs(difference) / previous) * 100);
  const direction = difference > 0 ? 'more' : 'less';
  return `${formatCurrency(Math.abs(difference))} ${direction} than ${previousName} (${percent}%)`;
}

/** A share as a whole percentage, showing "<1%" rather than "0%" for small amounts. */
export function formatShare(share: number) {
  const percent = Math.round(share * 100);
  return percent === 0 && share > 0 ? '<1%' : `${percent}%`;
}
