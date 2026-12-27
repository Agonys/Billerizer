import { buildCalendar } from './calendar.js';

const payment = {
  id: 'rent',
  name: 'Rent',
  categoryId: 'home',
  currency: 'EUR',
  expectedAmount: '-100.00',
  dayOfMonth: 31,
  createdOn: '2026-02-10',
};

const transaction = {
  id: 't1',
  title: 'Landlord',
  accountId: 'main',
  categoryId: 'home',
  currency: 'EUR',
  amount: '-99.50',
  bookedOn: '2026-01-31',
};

const statuses = (month: string, today: string) =>
  buildCalendar(month, today, [payment], []).payments.map(
    ({ status }) => status,
  );

describe('buildCalendar', () => {
  it('is upcoming up to the due date and overdue after it', () => {
    expect(statuses('2026-02', '2026-02-28')).toEqual(['upcoming']);
    expect(statuses('2026-02', '2026-03-01')).toEqual(['overdue']);
    expect(statuses('2026-03', '2026-03-01')).toEqual(['upcoming']);
  });

  it('leaves out unpaid months from before the payment was added', () => {
    expect(statuses('2026-01', '2026-02-10')).toEqual([]);
  });

  it('shows what was paid before the payment was added', () => {
    const calendar = buildCalendar(
      '2026-01',
      '2026-02-10',
      [payment],
      [transaction],
    );

    expect(calendar.payments).toMatchObject([
      { dueOn: '2026-01-31', status: 'paid', transaction: { id: 't1' } },
    ]);
  });

  it('adds up each currency on its own, what was paid by what it cost', () => {
    const calendar = buildCalendar(
      '2026-02',
      '2026-02-10',
      [
        payment,
        { ...payment, id: 'phone', expectedAmount: '-0.05', dayOfMonth: 5 },
        { ...payment, id: 'gym', currency: 'PLN' },
      ],
      [{ ...transaction, bookedOn: '2026-02-27' }],
    );

    expect(calendar.totals).toEqual([
      { currency: 'EUR', paid: '-99.50', upcoming: '0.00', overdue: '-0.05' },
      { currency: 'PLN', paid: '0.00', upcoming: '-100.00', overdue: '0.00' },
    ]);
  });
});
