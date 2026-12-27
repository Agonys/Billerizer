// Booking dates are YYYY-MM-DD strings, without a time or a time zone.

/** Today where the user is; toISOString() would give the UTC day. */
export function today(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${now.getFullYear()}-${month}-${day}`;
}

export function isDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);

  // Invalid dates have no ISO form, and 2026-02-31 comes back as another day.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(`${value}T`);
}

const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

export function formatDate(date: string): string {
  return formatter.format(new Date(`${date}T00:00:00Z`));
}

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

/** A timestamp of the API, in the user's own time zone. */
export function formatDateTime(timestamp: string): string {
  return timeFormatter.format(new Date(timestamp));
}

const dayAndMonth = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

/** "5 Dec", for places where the year is plain. */
export function formatDay(date: string): string {
  return dayAndMonth.format(new Date(`${date}T00:00:00Z`));
}

/** "1 – 26 Nov" */
export function formatDays(from: string, to: string): string {
  return dayAndMonth.formatRange(new Date(`${from}T00:00:00Z`), new Date(`${to}T00:00:00Z`));
}

/** The name of a date's month, or of another part of it. */
export function formatPart(date: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(undefined, { ...options, timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

export function addDays(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);

  return result.toISOString().slice(0, 10);
}

/** The 1st of the month that many months after the date's own. */
export function addMonths(date: string, months: number): string {
  const result = new Date(`${date.slice(0, 7)}-01T00:00:00Z`);
  result.setUTCMonth(result.getUTCMonth() + months);

  return result.toISOString().slice(0, 10);
}
