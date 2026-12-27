import { createDashboardData } from './dashboard-data.js';

describe('Dashboard activity (e2e)', () => {
  let data: Awaited<ReturnType<typeof createDashboardData>>;
  let ada: (typeof data)['ada'];
  let get: (typeof data)['get'];
  let dollars: string;

  beforeAll(async () => {
    data = await createDashboardData();
    ({ ada, get, dollars } = data);
  });

  afterAll(() => data.close());

  it('adds up money in and out and counts, month by month', async () => {
    const [eur, usd] = (await get('monthly-flows')).currencies;

    expect(eur.months).toHaveLength(12);
    expect(eur.months[0]).toEqual({
      month: '2025-07-01',
      moneyIn: '2100.00',
      moneyOut: '-1190.00',
      transactions: 6,
    });
    expect(eur.months.at(-1)).toEqual({
      month: '2026-06-01',
      moneyIn: '1000.00',
      moneyOut: '-895.00',
      transactions: 8,
    });
    expect(usd.months.at(-2)).toEqual({
      month: '2026-05-01',
      moneyIn: '0.00',
      moneyOut: '0.00',
      transactions: 0,
    });
    const own = await get('monthly-flows', { accountId: dollars });
    expect(own.currencies).toHaveLength(1);
  });

  it('adds up each day, per currency', async () => {
    const query = { from: '2026-06-02', to: '2026-06-05' };

    expect((await get('daily-totals', query)).days).toEqual([
      { date: '2026-06-02', currency: 'EUR', net: '1000.00' },
      { date: '2026-06-03', currency: 'EUR', net: '-200.00' },
      { date: '2026-06-04', currency: 'EUR', net: '-90.00' },
      { date: '2026-06-05', currency: 'USD', net: '-25.50' },
    ]);
    const own = await get('daily-totals', { ...query, accountId: dollars });
    expect(own.days).toHaveLength(1);
    await ada.get('/api/dashboard/daily-totals').expect(400);
  });
});
