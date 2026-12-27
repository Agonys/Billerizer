import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { findSeedUser, seedDatabase } from '../src/database/seed-data.js';
import { GRACE, signIn, type Browser } from './sign-in.js';
import { createTestApp } from './test-app.js';

// Seeded on this day, a user has EUR data from June 2025 to May 2026: each
// month a 2100 salary on the 25th and 1145 to 1190 of expenses.
const NOW = new Date('2026-06-15T12:00:00Z');

describe('Dashboard (e2e)', () => {
  let app: INestApplication<App>;
  let ada: Browser;
  let grace: Browser;
  let main: string;
  let dollars: string;
  const ids: Record<string, string> = {};
  const get = async (path: string, query: object = {}, user = ada) => {
    const { body } = await user
      .get(`/api/dashboard/${path}`)
      .query(query)
      .expect(200);
    return body;
  };
  const add = (fields: object) =>
    ada
      .post('/api/transactions')
      .send({ accountId: main, title: 'Extra', ...fields })
      .expect(201);

  beforeAll(async () => {
    // Only the date is faked: timers and the database keep running.
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    const context = await createTestApp();
    app = context.app;
    ada = await signIn(app);
    const user = await findSeedUser(context.db);
    await seedDatabase(context.db, user.id, NOW);
    grace = await signIn(app, GRACE);

    const accounts = await ada.get('/api/accounts').expect(200);
    main = accounts.body[0].id;
    const categories = await ada.get('/api/categories').expect(200);
    for (const { id, name } of categories.body) ids[name] = id;
    for (const name of ['Travel', 'Health']) {
      const { body } = await ada
        .post('/api/categories')
        .send({ name, color: 'blue' })
        .expect(201);
      ids[name] = body.id;
    }
    const usd = await ada
      .post('/api/accounts')
      .send({
        name: 'Dollars',
        currency: 'USD',
        openingBalance: '100',
        openingDate: '2026-06-01',
      })
      .expect(201);
    dollars = usd.body.id;

    // This month: six categories and one expense without any.
    await add({ amount: '1000', bookedOn: '2026-06-02' });
    const spending = [
      ['Rent', '-500', '2026-06-01'],
      ['Travel', '-200', '2026-06-03'],
      ['Groceries', '-90', '2026-06-04'],
      ['Fun', '-40', '2026-06-08'],
      ['Utilities', '-30', '2026-06-09'],
      ['Health', '-20', '2026-06-10'],
      [undefined, '-15', '2026-06-15'],
    ];
    for (const [name, amount, bookedOn] of spending) {
      await add({ amount, bookedOn, categoryId: name && ids[name] });
    }
    // Last month, in a week where "rest" outweighs a named category.
    await add({
      amount: '-25',
      bookedOn: '2026-05-20',
      categoryId: ids.Health,
    });
    await add({ accountId: dollars, amount: '-25.50', bookedOn: '2026-06-05' });
  });

  afterAll(async () => {
    vi.useRealTimers();
    await app.close();
  });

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
      amounts: [{ key: ids.Utilities, amount: '-76.00' }],
    });
    expect(eur.buckets[9]).toEqual({
      date: '2026-05-18',
      amounts: [
        { key: 'rest', amount: '-25.00' },
        { key: ids.Fun, amount: '-21.00' },
      ],
    });
    // The week of 8 June: Fun, Utilities and Health.
    expect(eur.buckets[12]).toEqual({
      date: '2026-06-08',
      amounts: [
        { key: ids.Fun, amount: '-40.00' },
        { key: ids.Utilities, amount: '-30.00' },
        { key: 'rest', amount: '-20.00' },
      ],
    });
  });

  it("shows nothing of another user's data", async () => {
    const empty = {
      comparedPeriod: { from: '2026-05-01', to: '2026-05-15' },
      accounts: [],
      currencies: [],
    };
    expect(await get('summary', {}, grace)).toEqual(empty);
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
