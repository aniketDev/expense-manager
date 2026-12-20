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

/** First day of the current month and of the next one, as `YYYY-MM-DD`. */
export function getCurrentMonthRange() {
  const now = new Date();
  return {
    start: toDateString(new Date(now.getFullYear(), now.getMonth(), 1)),
    end: toDateString(new Date(now.getFullYear(), now.getMonth() + 1, 1)),
  };
}

/** "Today", "Yesterday", or a short date such as "Fri, 18 Dec". */
export function formatDayLabel(value: string) {
  const now = new Date();
  if (value === toDateString(now)) return 'Today';
  if (value === toDateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) {
    return 'Yesterday';
  }
  return parseDateString(value).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}
