// Dates are YYYY-MM-DD strings, without a time or a time zone.

export function addDays(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return toIsoDate(result);
}

/** The same day some months earlier, or the last day of a shorter month. */
export function monthsBefore(date: string, months: number): string {
  const [year, month, day] = date.split('-').map(Number);
  // Day 0 is the last day of the month before.
  const lastDay = new Date(Date.UTC(year, month - months, 0)).getUTCDate();
  return toIsoDate(
    new Date(Date.UTC(year, month - 1 - months, Math.min(day, lastDay))),
  );
}

export const toIsoDate = (date: Date) => date.toISOString().slice(0, 10);
