/*
 * When upcoming payments are due. Imports nothing, so that Node's test runner can load it.
 * Dates are `YYYY-MM-DD`, which also compare correctly as text.
 */

export const REPEATS = ['never', 'weekly', 'monthly', 'yearly'] as const;
export type Repeat = (typeof REPEATS)[number];

export type Schedule = {
  /** The first due date. Later ones are counted from it, so the 31st comes back after February. */
  start_date: string;
  /** The oldest due date not yet paid or skipped. */
  next_date: string;
  repeat: Repeat;
  /** The last day a payment can be due. */
  end_date: string | null;
};

// In UTC, where every day has 24 hours.
const toText = (time: number) => new Date(time).toISOString().slice(0, 10);

/** The due date `count` repeats after `start`, on the last day of months that are too short. */
function dateAfter(start: string, repeat: Repeat, count: number): string {
  const [year, month, day] = start.split('-').map(Number);
  if (repeat === 'weekly') return toText(Date.UTC(year, month - 1, day + 7 * count));
  const months = month - 1 + count * (repeat === 'yearly' ? 12 : 1);
  const lastDay = new Date(Date.UTC(year, months + 1, 0)).getUTCDate();
  return toText(Date.UTC(year, months, Math.min(day, lastDay)));
}

/** The first due date after `date`, or `null` if there are no more. */
export function nextDueDate(
  { start_date, repeat, end_date }: Omit<Schedule, 'next_date'>,
  date: string,
): string | null {
  let next = start_date;
  if (repeat === 'never') return next > date ? next : null;
  for (let count = 1; next <= date; count++) next = dateAfter(start_date, repeat, count);
  return end_date && next > end_date ? null : next;
}

/** Every date still to be paid up to and including `until`, oldest first. */
export function dueDates(schedule: Schedule, until: string): string[] {
  const dates: string[] = [];
  let date: string | null = schedule.next_date;
  while (date && date <= until && !(schedule.end_date && date > schedule.end_date)) {
    dates.push(date);
    date = nextDueDate(schedule, date);
  }
  return dates;
}

export type DueDate<T> = {
  payment: T;
  date: string;
  /** Whether it is the payment's oldest date, the only one that can be paid or skipped now. */
  isNext: boolean;
};

/**
 * What to pay: every date up to `today` that is still to be paid, and the first one after it for
 * each payment. Both soonest first.
 */
export function listDueDates<T extends Schedule>(payments: T[], today: string) {
  const due: DueDate<T>[] = [];
  const later: DueDate<T>[] = [];
  for (const payment of payments) {
    const dates = dueDates(payment, today);
    due.push(...dates.map((date, index) => ({ payment, date, isNext: index === 0 })));
    const next = dates.length ? nextDueDate(payment, today) : payment.next_date;
    if (next) later.push({ payment, date: next, isNext: dates.length === 0 });
  }
  const byDate = (a: DueDate<T>, b: DueDate<T>) => a.date.localeCompare(b.date);
  return { due: due.sort(byDate), later: later.sort(byDate) };
}
