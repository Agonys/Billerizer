import type { Schemas } from '@billerizer/api-client';
import { addDays, addMonths } from '#lib/shared/dates.ts';

/** Whole weeks from Monday that cover the month starting at `month`. */
export function monthGrid(month: string): string[] {
  // getUTCDay() counts from Sunday.
  const before = (new Date(`${month}T00:00:00Z`).getUTCDay() + 6) % 7;
  const next = addMonths(month, 1);

  const days: string[] = [];
  for (let day = addDays(month, -before); day < next || days.length % 7 !== 0;) {
    days.push(day);
    day = addDays(day, 1);
  }

  return days;
}

export function groupByDay(transactions: Schemas['TransactionResponse'][]) {
  return Map.groupBy(transactions, ({ bookedOn }) => bookedOn);
}
