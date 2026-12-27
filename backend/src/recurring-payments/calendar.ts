import type {
  CalendarPaymentResponse,
  CalendarResponse,
  CalendarTotalsResponse,
  PaidByResponse,
  PaymentStatus,
} from './calendar.dto.js';
import { dueDate } from './due-date.js';
import {
  matchPayments,
  occurrenceKey,
  type MatchablePayment,
  type MatchableTransaction,
} from './matching.js';
import { fromCents, toCents } from './money.js';

export interface CalendarPayment extends MatchablePayment {
  name: string;
  /** The day it was added, as YYYY-MM-DD. */
  createdOn: string;
}

export type CalendarTransaction = MatchableTransaction & PaidByResponse;

const STATUSES_OF_TOTALS = ['paid', 'upcoming', 'overdue'] as const;

function totalsOf(
  payments: CalendarPaymentResponse[],
): CalendarTotalsResponse[] {
  const currencies = [...new Set(payments.map(({ currency }) => currency))];

  return currencies.sort().map((currency) => {
    const sum = (status: PaymentStatus) =>
      fromCents(
        payments
          .filter((item) => item.currency === currency)
          .filter((item) => item.status === status)
          .reduce(
            (total, item) =>
              total + toCents(item.transaction?.amount ?? item.expectedAmount),
            0,
          ),
      );
    const [paid, upcoming, overdue] = STATUSES_OF_TOTALS.map(sum);
    return { currency, paid, upcoming, overdue };
  });
}

/**
 * The payments of one month (YYYY-MM). Months before a payment was added show
 * it only if a transaction paid it: nothing was overdue then.
 */
export function buildCalendar(
  month: string,
  today: string,
  payments: CalendarPayment[],
  transactions: CalendarTransaction[],
): CalendarResponse {
  const matches = matchPayments(payments, transactions);

  const items = payments.flatMap((payment): CalendarPaymentResponse[] => {
    const match = matches.get(occurrenceKey(payment.id, month));
    if (!match && month < payment.createdOn.slice(0, 7)) return [];

    const dueOn = dueDate(month, payment.dayOfMonth);
    const unpaid = dueOn < today ? 'overdue' : 'upcoming';

    return [
      {
        paymentId: payment.id,
        name: payment.name,
        categoryId: payment.categoryId,
        currency: payment.currency,
        expectedAmount: payment.expectedAmount,
        dueOn,
        status: match ? 'paid' : unpaid,
        transaction: match
          ? {
              id: match.id,
              title: match.title,
              accountId: match.accountId,
              amount: match.amount,
              bookedOn: match.bookedOn,
            }
          : null,
      },
    ];
  });
  items.sort(
    (a, b) => a.dueOn.localeCompare(b.dueOn) || a.name.localeCompare(b.name),
  );

  return { month, payments: items, totals: totalsOf(items) };
}
