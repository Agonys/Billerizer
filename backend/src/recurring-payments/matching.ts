import { monthsBefore } from '../common/dates.js';
import { dueDate } from './due-date.js';
import { toCents } from './money.js';

/** How far a transaction may be from the expected amount, either way. */
export const AMOUNT_TOLERANCE_PERCENT = 10;
/** How many days before or after the due date it may be booked. */
export const DATE_WINDOW_DAYS = 5;

export interface MatchablePayment {
  id: string;
  categoryId: string | null;
  currency: string;
  expectedAmount: string;
  dayOfMonth: number;
}

export interface MatchableTransaction {
  id: string;
  categoryId: string | null;
  currency: string;
  amount: string;
  bookedOn: string;
}

/** One month's occurrence of a payment. `month` is YYYY-MM. */
export const occurrenceKey = (paymentId: string, month: string) =>
  `${paymentId} ${month}`;

const daysBetween = (from: string, to: string) =>
  Math.abs(Date.parse(to) - Date.parse(from)) / 86_400_000;

/** Every month the transaction could pay the payment in. */
function candidates<T extends MatchableTransaction>(
  payment: MatchablePayment,
  transaction: T,
) {
  if (
    transaction.categoryId !== payment.categoryId ||
    transaction.currency !== payment.currency
  ) {
    return [];
  }

  const expected = toCents(payment.expectedAmount);
  const amountOff = Math.abs(toCents(transaction.amount) - expected);
  if (amountOff * 100 > Math.abs(expected) * AMOUNT_TOLERANCE_PERCENT) {
    return [];
  }

  // The window may reach into the month before or after.
  const bookedMonth = `${transaction.bookedOn.slice(0, 7)}-01`;
  return [1, 0, -1].flatMap((back) => {
    const month = monthsBefore(bookedMonth, back).slice(0, 7);
    const due = dueDate(month, payment.dayOfMonth);
    const daysOff = daysBetween(due, transaction.bookedOn);
    if (daysOff > DATE_WINDOW_DAYS) return [];

    const key = occurrenceKey(payment.id, month);
    return [{ key, due, daysOff, amountOff, transaction }];
  });
}

/**
 * Which transaction paid which occurrence, by `occurrenceKey`. A transaction
 * pays one occurrence at most: the closest pairs are taken first, by date and
 * then by amount.
 *
 * Give it every transaction, not only one month's: the answer for a month must
 * not change with the month that is looked at.
 */
export function matchPayments<T extends MatchableTransaction>(
  payments: MatchablePayment[],
  transactions: T[],
): Map<string, T> {
  const pairs = payments
    .flatMap((payment) =>
      transactions.flatMap((transaction) => candidates(payment, transaction)),
    )
    .sort(
      (a, b) =>
        a.daysOff - b.daysOff ||
        a.amountOff - b.amountOff ||
        a.due.localeCompare(b.due) ||
        a.key.localeCompare(b.key) ||
        a.transaction.id.localeCompare(b.transaction.id),
    );

  const matches = new Map<string, T>();
  const used = new Set<string>();
  for (const { key, transaction } of pairs) {
    if (matches.has(key) || used.has(transaction.id)) continue;
    matches.set(key, transaction);
    used.add(transaction.id);
  }
  return matches;
}
