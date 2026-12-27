import { toIsoDate } from '../common/dates.js';

/**
 * The day a monthly payment is due in a month (YYYY-MM): its day of the month,
 * or the last day of a month that is too short.
 */
export function dueDate(month: string, dayOfMonth: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  // Day 0 of the next month is the last day of this one.
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return toIsoDate(
    new Date(Date.UTC(year, monthNumber - 1, Math.min(dayOfMonth, lastDay))),
  );
}
