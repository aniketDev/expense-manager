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

/** How many dates come before `next_date`, counted from the first. */
function countBefore({ start_date, next_date, repeat }: Schedule) {
  let count = 0;
  while (repeat !== 'never' && dateAfter(start_date, repeat, count) < next_date) count++;
  return count;
}

/** The last due date of `count` payments, the next one included. */
export const lastDueDate = (schedule: Schedule, count: number) =>
  schedule.repeat === 'never'
    ? schedule.next_date
    : dateAfter(schedule.start_date, schedule.repeat, countBefore(schedule) + count - 1);

/** How many payments are left, the next one included, or `null` if it doesn't end. */
export function paymentsLeft(schedule: Schedule): number | null {
  const { start_date, repeat, end_date } = schedule;
  if (repeat === 'never') return 1;
  if (!end_date) return null;
  const before = countBefore(schedule);
  let count = 0;
  while (dateAfter(start_date, repeat, before + count) <= end_date) count++;
  return count;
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

/** What is still to be paid for dates in `month` (`YYYY-MM-01`), paid late or not. */
export function amountDueIn(payments: (Schedule & { amount: number })[], month: string) {
  // Compared as text, so a shorter month needs no other last day.
  const lastDay = `${month.slice(0, 8)}31`;
  // In paise, so that rounding can't creep in.
  const paise = payments.reduce(
    (sum, payment) =>
      sum +
      dueDates(payment, lastDay).filter((date) => date >= month).length *
        Math.round(payment.amount * 100),
    0,
  );
  return paise / 100;
}

export type DueReminder<T> = { payment: T; date: string; isDayBefore: boolean; at: Date };

/** How far ahead to look for reminders, so that yearly payments get theirs. */
const REMINDER_DAYS = 400;

/** The next `max` reminders, soonest first, each at the same time of day on the phone's clock. */
export function nextReminders<T extends Schedule>(
  payments: T[],
  { hour, minute, dayBefore }: { hour: number; minute: number; dayBefore: boolean },
  now: Date,
  max: number,
): DueReminder<T>[] {
  const until = toText(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + REMINDER_DAYS));
  return payments
    .flatMap((payment) =>
      dueDates(payment, until).flatMap((date) => {
        const [year, month, day] = date.split('-').map(Number);
        return (dayBefore ? [true, false] : [false]).map((isDayBefore) => ({
          payment,
          date,
          isDayBefore,
          at: new Date(year, month - 1, day - Number(isDayBefore), hour, minute),
        }));
      }),
    )
    .filter(({ at }) => at > now)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, max);
}
