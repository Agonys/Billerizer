import request from 'supertest';
import { createDashboardData } from './dashboard-data.js';

describe('Dashboard (e2e)', () => {
  let data: Awaited<ReturnType<typeof createDashboardData>>;
  let app: (typeof data)['app'];
  let ada: (typeof data)['ada'];
  let grace: (typeof data)['grace'];
  let get: (typeof data)['get'];
  let main: string;
  let dollars: string;
  let ids: Record<string, string>;

  beforeAll(async () => {
    data = await createDashboardData();
    ({ app, ada, grace, get, main, dollars, ids } = data);
  });

  afterAll(() => data.close());

  it('sums up balances and this month, per currency', async () => {
    const body = await get('summary');

    // Main: 2500 opening + 25200 salaries - 14010 expenses - 25 + 105 this month.
    expect(body.accounts).toEqual([
      { id: dollars, name: 'Dollars', currency: 'USD', balance: '74.50' },
      { id: main, name: 'Main', currency: 'EUR', balance: '13770.00' },
    ]);
    expect(body.comparedPeriod).toEqual({
      from: '2026-05-01',
      to: '2026-05-15',
    });
    const [eur, usd] = body.currencies;
    expect(eur).toMatchObject({
      currency: 'EUR',
      balance: '13770.00',
      thisMonth: { moneyIn: '1000.00', moneyOut: '-895.00', net: '105.00' },
      // 1 to 15 May: Rent 953, Power 73 and Market 88. No salary yet.
      lastMonthToDate: {
        moneyIn: '0.00',
        moneyOut: '-1114.00',
        net: '-1114.00',
      },
      change: { moneyIn: '1000.00', moneyOut: '219.00', net: '1219.00' },
      // No money had come in by 15 May. 219 of 1114.
      changePercent: { moneyIn: null, moneyOut: '19.7' },
      // 6 per month from January to May, one more in May and 8 in June.
      transactionsThisYear: 39,
      biggestExpense: { amount: '-500.00', bookedOn: '2026-06-01' },
      averageDailySpend: '-59.67',
      topCategory: { key: ids.Rent, name: 'Rent', amount: '-500.00' },
      savingsRate: '10.5',
    });
    expect(usd).toMatchObject({
      currency: 'USD',
      balance: '74.50',
      lastMonthToDate: { moneyIn: '0.00', moneyOut: '0.00', net: '0.00' },
      transactionsThisYear: 1,
      topCategory: { key: 'uncategorised', name: null, amount: '-25.50' },
      savingsRate: null,
    });
  });

  it('follows the balance over time', async () => {
    const year = await get('balance-history', { range: '1y' });
    expect(year).toMatchObject({
      range: '1y',
      bucket: 'month',
      from: '2025-07-01',
      to: '2026-06-15',
    });
    const [eur, usd] = year.currencies;
    expect(eur.points).toHaveLength(12);
    // 2500 + two salaries, minus 1145 and 1190.
    expect(eur.points[0]).toEqual({ date: '2025-07-01', balance: '4365.00' });
    expect(eur.points.at(-1)).toEqual({
      date: '2026-06-01',
      balance: '13770.00',
    });
    // No point before the account existed.
    expect(usd.points).toEqual([{ date: '2026-06-01', balance: '74.50' }]);

    const month = await get('balance-history', {
      range: '1m',
      accountId: dollars,
    });
    expect(month.currencies).toHaveLength(1);
    const { points } = month.currencies[0];
    expect(points).toHaveLength(15);
    expect(points[0]).toEqual({ date: '2026-06-01', balance: '100.00' });
    expect(points[4]).toEqual({ date: '2026-06-05', balance: '74.50' });

    const all = await get('balance-history', { range: 'all' });
    expect(all).toMatchObject({ bucket: 'month', from: '2025-06-01' });
    // 2500 + 2100 - 1145.
    expect(all.currencies[0].points[0].balance).toBe('3455.00');
  });

  it('splits spending into the top categories and the rest', async () => {
    const body = await get('category-distribution', { range: '1m' });
    const [eur, usd] = body.currencies;

    // 1m starts on 16 May: the seeded Cinema of 21 May counts too.
    expect(eur.total).toBe('-966.00');
    expect(
      eur.categories.map((c: { name: string; key: string; amount: string }) => [
        c.name ?? c.key,
        c.amount,
      ]),
    ).toEqual([
      ['Rent', '-500.00'],
      ['Travel', '-200.00'],
      ['Groceries', '-115.00'],
      ['Fun', '-61.00'],
      ['Health', '-45.00'],
      // Uncategorised does not take one of the five places.
      ['uncategorised', '-15.00'],
      // Utilities is sixth.
      ['rest', '-30.00'],
    ]);
    expect(usd).toMatchObject({
      total: '-25.50',
      categories: [{ key: 'uncategorised', amount: '-25.50' }],
    });
  });

  it('splits spending over time, biggest first in each bucket', async () => {
    const body = await get('category-history', {
      range: '3m',
      accountId: main,
    });
    expect(body).toMatchObject({ bucket: 'week', from: '2026-03-16' });
    const [eur] = body.currencies;
    expect(eur.buckets).toHaveLength(14);
    // The week of 6 April has no seeded expense but Power on the 8th.
    expect(eur.buckets[3]).toEqual({
      date: '2026-04-06',
      total: '-76.00',
      amounts: [{ key: ids.Utilities, amount: '-76.00' }],
    });
    expect(eur.buckets[9]).toEqual({
      date: '2026-05-18',
      total: '-46.00',
      amounts: [
        { key: 'rest', amount: '-25.00' },
        { key: ids.Fun, amount: '-21.00' },
      ],
    });
    // The week of 8 June: Fun, Utilities and Health.
    expect(eur.buckets[12]).toEqual({
      date: '2026-06-08',
      total: '-90.00',
      amounts: [
        { key: ids.Fun, amount: '-40.00' },
        { key: ids.Utilities, amount: '-30.00' },
        { key: 'rest', amount: '-20.00' },
      ],
    });
  });

  it('covers this month by days', async () => {
    const body = await get('category-history', {
      range: 'month',
      accountId: main,
    });
    expect(body).toMatchObject({
      bucket: 'day',
      from: '2026-06-01',
      to: '2026-06-15',
    });
    const [eur] = body.currencies;
    expect(eur.total).toBe('-895.00');
    expect(eur.buckets).toHaveLength(15);
    expect(eur.buckets[0]).toMatchObject({
      date: '2026-06-01',
      total: '-500.00',
    });
    expect(eur.buckets[1]).toEqual({
      date: '2026-06-02',
      total: '0.00',
      amounts: [],
    });
    // 500 of 895.
    expect(eur.categories[0]).toMatchObject({ name: 'Rent', percent: '55.9' });

    for (const path of ['balance-history', 'category-distribution']) {
      expect(await get(path, { range: 'month' })).toMatchObject({
        from: '2026-06-01',
      });
    }
  });

  it("shows nothing of another user's data", async () => {
    const empty = {
      comparedPeriod: { from: '2026-05-01', to: '2026-05-15' },
      accounts: [],
      currencies: [],
    };
    expect(await get('summary', {}, grace)).toEqual(empty);
    const flows = await get('monthly-flows', { accountId: main }, grace);
    expect(flows).toEqual({ currencies: [] });
    const days = { from: '2026-01-01', to: '2026-12-31', accountId: main };
    expect(await get('daily-totals', days, grace)).toEqual({ days: [] });
    expect(await get('summary', { accountId: main }, grace)).toEqual(empty);
    for (const path of [
      'balance-history',
      'category-distribution',
      'category-history',
    ]) {
      const query = { range: 'all', accountId: main };
      expect((await get(path, query, grace)).currencies).toEqual([]);
    }
  });

  it('rejects a bad range or account id, and visitors', async () => {
    await ada.get('/api/dashboard/balance-history').expect(400);
    await ada
      .get('/api/dashboard/category-history')
      .query({ range: '2y' })
      .expect(400);
    await ada
      .get('/api/dashboard/summary')
      .query({ accountId: 'all' })
      .expect(400);
    await request(app.getHttpServer())
      .get('/api/dashboard/summary')
      .expect(401);
  });
});
