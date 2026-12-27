import { describe, expect, it } from 'vitest';
import { summarizeUpcoming } from './upcoming.ts';

const payment = {
  paymentId: 'netflix',
  name: 'Netflix',
  categoryId: null,
  currency: 'EUR',
  expectedAmount: '-12.00',
  dueOn: '2026-12-28',
  status: 'upcoming',
  transaction: null,
} as const;

const calendar = {
  month: '2026-12',
  payments: [
    { ...payment, name: 'Rent', status: 'overdue' as const },
    { ...payment, currency: 'PLN', name: 'Gym' },
    payment,
  ],
  totals: [{ currency: 'EUR', paid: '0.00', upcoming: '-12.00', overdue: '-12.00' }],
};

describe('summarizeUpcoming', () => {
  it('counts one currency only', () => {
    expect(summarizeUpcoming(calendar, 'EUR')).toMatchObject({
      upcoming: '-12.00',
      overdue: '-12.00',
      count: 1,
      next: { name: 'Netflix' },
    });
  });

  it('is zero without payments in the currency', () => {
    expect(summarizeUpcoming(calendar, 'USD')).toEqual({
      upcoming: '0.00',
      overdue: '0.00',
      count: 0,
      next: undefined,
    });
  });
});
