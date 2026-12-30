/** Formats a date as `YYYY-MM-DD` in local time. `toISOString()` would shift the day. */
export function toDateString(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Parses `YYYY-MM-DD` as local midnight. `new Date(value)` would read it as UTC. */
export function parseDateString(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** The current month, as its first day (`YYYY-MM-01`). */
export function getCurrentMonth() {
  const now = new Date();
  return toDateString(new Date(now.getFullYear(), now.getMonth(), 1));
}

/** Moves a `YYYY-MM-01` month forwards, or backwards if `count` is negative. */
export function addMonths(month: string, count: number) {
  const date = parseDateString(month);
  return toDateString(new Date(date.getFullYear(), date.getMonth() + count, 1));
}

/** A month and year, such as "December 2026". */
export function formatMonth(month: string) {
  return parseDateString(month).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

/** "Today", "Yesterday", or a short date such as "Fri, 18 Dec", with the year if it is not this year. */
export function formatDayLabel(value: string) {
  const now = new Date();
  if (value === toDateString(now)) return 'Today';
  if (value === toDateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) {
    return 'Yesterday';
  }
  const date = parseDateString(value);
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
}

/** A time of day as the phone writes it, such as "8:00 pm". */
export function formatTime(date: Date) {
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/** "Jul – Dec 2025", or with both years when they differ. */
export function formatMonthRange(first: string, last: string) {
  const format = (month: string, withYear: boolean) =>
    parseDateString(month).toLocaleDateString(undefined, {
      month: 'short',
      year: withYear ? 'numeric' : undefined,
    });
  return `${format(first, first.slice(0, 4) !== last.slice(0, 4))} – ${format(last, true)}`;
}
