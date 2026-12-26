import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { GRACE, signIn, type Browser } from './sign-in.js';
import { createTestApp } from './test-app.js';

describe("Another user's data (e2e)", () => {
  let app: INestApplication<App>;
  let ada: Browser;
  let grace: Browser;
  let adas: { account: string; category: string; transaction: string };
  let graces: { account: string; category: string; transaction: string };

  async function createData(user: Browser) {
    // The same names for both users: they are unique per user only.
    const account = await user
      .post('/api/accounts')
      .send({
        name: 'Main',
        currency: 'EUR',
        openingBalance: '100',
        openingDate: '2026-01-01',
      })
      .expect(201);
    const category = await user
      .post('/api/categories')
      .send({ name: 'Food', color: 'green' })
      .expect(201);
    const transaction = await user
      .post('/api/transactions')
      .send({
        accountId: account.body.id,
        categoryId: category.body.id,
        title: 'Market',
        amount: '-10.00',
        bookedOn: '2026-03-10',
      })
      .expect(201);

    return {
      account: account.body.id as string,
      category: category.body.id as string,
      transaction: transaction.body.id as string,
    };
  }

  /** What Ada sees, to prove that Grace changed nothing. */
  async function adasData() {
    const [accounts, categories, transactions] = await Promise.all(
      ['accounts', 'categories', 'transactions'].map((path) =>
        ada.get(`/api/${path}`).expect(200),
      ),
    );
    return [accounts.body, categories.body, transactions.body];
  }

  beforeAll(async () => {
    ({ app } = await createTestApp());
    ada = await signIn(app);
    grace = await signIn(app, GRACE);
    adas = await createData(ada);
    graces = await createData(grace);
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists only your own data', async () => {
    const accounts = await grace.get('/api/accounts').expect(200);
    expect(accounts.body).toMatchObject([{ id: graces.account }]);
    const categories = await grace.get('/api/categories').expect(200);
    expect(categories.body).toMatchObject([{ id: graces.category }]);
    const search = await grace
      .get('/api/categories')
      .query({ search: 'Food' })
      .expect(200);
    expect(search.body).toMatchObject([{ id: graces.category }]);

    const transactions = await grace.get('/api/transactions').expect(200);
    expect(transactions.body).toMatchObject({
      total: 1,
      items: [{ id: graces.transaction }],
    });
    for (const query of [
      { accountId: adas.account },
      { categoryId: adas.category },
    ]) {
      const filtered = await grace
        .get('/api/transactions')
        .query(query)
        .expect(200);
      expect(filtered.body).toMatchObject({ total: 0, items: [] });
    }
  });

  it("answers 404 for another user's ids", async () => {
    const before = await adasData();

    await grace.get(`/api/categories/${adas.category}`).expect(404);
    await grace
      .patch(`/api/categories/${adas.category}`)
      .send({ name: 'Mine' })
      .expect(404);
    await grace.delete(`/api/categories/${adas.category}`).expect(404);
    await grace
      .patch(`/api/accounts/${adas.account}`)
      .send({ openingBalance: '0' })
      .expect(404);
    await grace.get(`/api/transactions/${adas.transaction}`).expect(404);
    await grace
      .patch(`/api/transactions/${adas.transaction}`)
      .send({ title: 'Mine', accountId: graces.account })
      .expect(404);
    await grace.delete(`/api/transactions/${adas.transaction}`).expect(404);

    expect(await adasData()).toEqual(before);
  });

  it("refuses another user's account or category on a transaction", async () => {
    const before = await adasData();
    const transaction = {
      accountId: graces.account,
      title: 'Sneaky',
      amount: '-1.00',
      bookedOn: '2026-03-11',
    };

    for (const fields of [
      { accountId: adas.account },
      { categoryId: adas.category },
    ]) {
      await grace
        .post('/api/transactions')
        .send({ ...transaction, ...fields })
        .expect(400);
      await grace
        .patch(`/api/transactions/${graces.transaction}`)
        .send(fields)
        .expect(400);
    }

    expect(await adasData()).toEqual(before);
    const own = await grace.get('/api/transactions').expect(200);
    expect(own.body).toMatchObject({
      total: 1,
      items: [{ accountId: graces.account, categoryId: graces.category }],
    });
  });
});
