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
