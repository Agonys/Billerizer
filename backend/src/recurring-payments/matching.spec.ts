import { matchPayments, occurrenceKey } from './matching.js';

const rent = {
  id: 'rent',
  categoryId: 'home',
  currency: 'EUR',
  expectedAmount: '-100.00',
  dayOfMonth: 10,
};

const paid = (fields: object = {}) => ({
  id: 't1',
  categoryId: 'home',
  currency: 'EUR',
  amount: '-100.00',
  bookedOn: '2026-03-10',
  ...fields,
});

/** The transaction that paid rent in March 2026. */
const march = (...transactions: ReturnType<typeof paid>[]) =>
  matchPayments([rent], transactions).get(occurrenceKey('rent', '2026-03'))?.id;

describe('matchPayments', () => {
  it.each(['-90.00', '-110.00'])('takes an amount of %s', (amount) => {
    expect(march(paid({ amount }))).toBe('t1');
  });

  it.each(['-89.99', '-110.01'])('refuses an amount of %s', (amount) => {
    expect(march(paid({ amount }))).toBeUndefined();
  });

  it.each(['2026-03-05', '2026-03-15'])('takes a booking on %s', (bookedOn) => {
    expect(march(paid({ bookedOn }))).toBe('t1');
  });

  it.each(['2026-03-04', '2026-03-16'])(
    'refuses a booking on %s',
    (bookedOn) => {
      expect(march(paid({ bookedOn }))).toBeUndefined();
    },
  );

  it.each([{ categoryId: 'food' }, { categoryId: null }, { currency: 'PLN' }])(
    'refuses %o',
    (fields) => {
      expect(march(paid(fields))).toBeUndefined();
    },
  );

  it('reaches into the month before and after', () => {
    const early = matchPayments(
      [{ ...rent, dayOfMonth: 1 }],
      [paid({ bookedOn: '2026-02-26' })],
    );
    // Due on 30 April.
    const late = matchPayments(
      [{ ...rent, dayOfMonth: 31 }],
      [paid({ bookedOn: '2026-05-02' })],
    );

    expect([...early.keys()]).toEqual([occurrenceKey('rent', '2026-03')]);
    expect([...late.keys()]).toEqual([occurrenceKey('rent', '2026-04')]);
  });

  it('does not let one transaction pay two payments', () => {
    const matches = matchPayments(
      [rent, { ...rent, id: 'parking', dayOfMonth: 12 }],
      [paid({ bookedOn: '2026-03-12' })],
    );

    expect([...matches.keys()]).toEqual([occurrenceKey('parking', '2026-03')]);
  });

  it('pays two alike payments with two transactions', () => {
    const matches = matchPayments(
      [rent, { ...rent, id: 'twin' }],
      [paid(), paid({ id: 't2' })],
    );

    expect(matches.size).toBe(2);
    expect(new Set([...matches.values()].map(({ id }) => id)).size).toBe(2);
  });

  it('takes the closest transaction, by date and then by amount', () => {
    expect(
      march(
        paid({ id: 'far', bookedOn: '2026-03-07' }),
        paid({ id: 'rough', amount: '-105.00' }),
        paid({ id: 'exact' }),
      ),
    ).toBe('exact');
  });
});
