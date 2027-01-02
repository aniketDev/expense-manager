import type { Category } from '@/hooks/use-categories';
import { addMonths, getCurrentMonth, parseDateString } from '@/utils/date';
import { formatCurrency } from '@/utils/format';
import { merchantKey } from '@/utils/merchant';

type Entry = {
  amount: number;
  expense_date: string;
  merchant: string | null;
  category: Category;
  paid_by?: string;
  place?: { id: string; name: string };
};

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
  const byCategory = new Map<
    string,
    { category: Category; place: Entry['place']; total: number }
  >();
  let total = 0;
  for (const { amount, expense_date, category, place } of entries) {
    if (!expense_date.startsWith(month.slice(0, 7))) continue;
    total += amount;
    const row = byCategory.get(category.id) ?? { category, place, total: 0 };
    row.total += amount;
    byCategory.set(category.id, row);
  }
  return [...byCategory.values()]
    .sort((a, b) => b.total - a.total || a.category.name.localeCompare(b.category.name))
    .map((row) => ({ ...row, share: total > 0 ? row.total / total : 0 }));
}

/**
 * Spending at each merchant in `month`, largest first, apart for each place. Expenses without one
 * are left out.
 */
export function merchantBreakdown(entries: Entry[], month: string) {
  const byMerchant = new Map<
    string,
    {
      key: string;
      name: string;
      category: Category;
      place: Entry['place'];
      count: number;
      total: number;
    }
  >();
  for (const { amount, expense_date, merchant, category, place } of entries) {
    const name = merchantKey(merchant);
    const key = place ? `${place.id} ${name}` : name;
    if (!name || !expense_date.startsWith(month.slice(0, 7))) continue;
    const row = byMerchant.get(key);
    // The oldest come first, so this ends with the latest spelling and category.
    byMerchant.set(key, {
      key,
      name: merchant!.trim(),
      category,
      place,
      count: (row?.count ?? 0) + 1,
      total: (row?.total ?? 0) + amount,
    });
  }
  return [...byMerchant.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}

/** How much was spent in each place in `month`, largest first, with its share of the total. */
export function placeBreakdown(entries: Entry[], month: string) {
  const byPlace = new Map<string, { id: string; name: string; total: number }>();
  let total = 0;
  for (const { amount, expense_date, place } of entries) {
    if (!place || !expense_date.startsWith(month.slice(0, 7))) continue;
    total += amount;
    byPlace.set(place.id, { ...place, total: (byPlace.get(place.id)?.total ?? 0) + amount });
  }
  return [...byPlace.values()]
    .map((row) => ({ ...row, share: total > 0 ? row.total / total : 0 }))
    .sort((a, b) => b.total - a.total);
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

/**
 * "₹100 less than November", or how else `month` compares with the one before. The current month
 * is compared with the same days of the last one: "₹100 less than 1–25 November".
 */
export function compareWithPreviousMonth(entries: Entry[], month: string) {
  const previousMonth = addMonths(month, -1);
  const start = parseDateString(previousMonth);
  const daysInPrevious = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  const lastDay = month === getCurrentMonth() ? new Date().getDate() : daysInPrevious;

  const sumOf = (inMonth: string, untilDay = 31) =>
    entries.reduce(
      (sum, { amount, expense_date }) =>
        expense_date.startsWith(inMonth.slice(0, 7)) &&
        Number(expense_date.slice(8, 10)) <= untilDay
          ? sum + amount
          : sum,
      0,
    );
  const total = sumOf(month);
  const previous = sumOf(previousMonth, lastDay);

  const monthName = start.toLocaleDateString(undefined, { month: 'long' });
  const previousName =
    lastDay >= daysInPrevious
      ? monthName
      : lastDay === 1
        ? `1 ${monthName}`
        : `1–${lastDay} ${monthName}`;
  const inPrevious = `${lastDay >= daysInPrevious ? 'in' : 'on'} ${previousName}`;
  const difference = Math.round((total - previous) * 100) / 100;
  if (difference === 0) return `The same as ${previousName}`;
  if (previous === 0) return `Nothing was spent ${inPrevious}`;

  const direction = difference > 0 ? 'more' : 'less';
  return `${formatCurrency(Math.abs(difference))} ${direction} than ${previousName}`;
}

/** A share as a whole percentage, showing "<1%" rather than "0%" for small amounts. */
export function formatShare(share: number) {
  const percent = Math.round(share * 100);
  return percent === 0 && share > 0 ? '<1%' : `${percent}%`;
}
