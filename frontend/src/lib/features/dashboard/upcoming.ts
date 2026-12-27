import type { Schemas } from '@billerizer/api-client';

/** What a month still asks for in one currency. The API has added up the amounts. */
export function summarizeUpcoming(
  { payments, totals }: Schemas['CalendarResponse'],
  currency: string,
) {
  const total = totals.find((item) => item.currency === currency);
  // By due date, as the API sends them.
  const upcoming = payments.filter(
    (payment) => payment.currency === currency && payment.status === 'upcoming',
  );

  return {
    upcoming: total?.upcoming ?? '0.00',
    overdue: total?.overdue ?? '0.00',
    count: upcoming.length,
    next: upcoming[0],
  };
}
