import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { findSeedUser, seedDatabase } from '../src/database/seed-data.js';
import { GRACE, signIn, type Browser } from './sign-in.js';
import { createTestApp } from './test-app.js';

// Seeded on this day, a user has EUR data from June 2025 to May 2026: each
// month a 2100 salary on the 25th and 1145 to 1190 of expenses.
const NOW = new Date('2026-06-15T12:00:00Z');

/**
 * Ada with the seeded year, this month's transactions and a dollar account,
 * and Grace with nothing. Fakes the date: call `close` when done.
 */
export async function createDashboardData() {
  // Only the date is faked: timers and the database keep running.
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  const context = await createTestApp();
  const app: INestApplication<App> = context.app;
  const ada = await signIn(app);
  const user = await findSeedUser(context.db);
  await seedDatabase(context.db, user.id, NOW);
  const grace = await signIn(app, GRACE);
  const ids: Record<string, string> = {};
  const add = (fields: object) =>
    ada
      .post('/api/transactions')
      .send({ accountId: main, title: 'Extra', ...fields })
      .expect(201);

  const accounts = await ada.get('/api/accounts').expect(200);
  const main: string = accounts.body[0].id;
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
  const dollars: string = usd.body.id;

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

  const get = async (path: string, query: object = {}, user: Browser = ada) => {
    const { body } = await user
      .get(`/api/dashboard/${path}`)
      .query(query)
      .expect(200);
    return body;
  };

  const close = async () => {
    vi.useRealTimers();
    await app.close();
  };

  return { app, ada, grace, main, dollars, ids, get, add, close };
}
