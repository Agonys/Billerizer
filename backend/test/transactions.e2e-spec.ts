import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { signIn, type Browser } from './sign-in.js';
import { createTestApp } from './test-app.js';

describe('Accounts and transactions (e2e)', () => {
  let app: INestApplication<App>;
  let accountId: string;
  let categoryId: string;
  let browser: Browser;
  const api = () => browser;
  const url = '/api/transactions';
  const add = (fields: object) =>
    api()
      .post(url)
      .send({
        accountId,
        title: 'Market',
        amount: '-10.00',
        bookedOn: '2026-03-10',
        ...fields,
      });
  const titles = async (query: object) => {
    const { body } = await api().get(url).query(query).expect(200);
    return (body.items as { title: string }[]).map((item) => item.title);
  };

  beforeAll(async () => {
    ({ app } = await createTestApp());
    browser = await signIn(app);

    const account = await api()
      .post('/api/accounts')
      .send({
        name: 'Main',
        currency: 'EUR',
        openingBalance: '100',
        openingDate: '2026-01-01',
      })
      .expect(201);
    accountId = account.body.id;
    const category = await api()
      .post('/api/categories')
      .send({ name: 'Food', color: 'green' })
      .expect(201);
    categoryId = category.body.id;

    await add({ title: 'Salary', amount: '2000', bookedOn: '2026-02-25' });
    await add({ title: 'Market', categoryId });
    await add({ title: 'Cinema', description: 'with friends' });
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists and updates accounts', async () => {
    const { body } = await api()
      .patch(`/api/accounts/${accountId}`)
      .send({ openingBalance: '250.5' })
      .expect(200);
    expect(body).toMatchObject({ openingBalance: '250.50', currency: 'EUR' });

    await api()
      .patch(`/api/accounts/${accountId}`)
      .send({ currency: 'USD' })
      .expect(400);
    const list = await api().get('/api/accounts').expect(200);
    expect(list.body).toHaveLength(1);
  });

  it('filters, sorts and pages', async () => {
    expect(await titles({ from: '2026-03-01', to: '2026-03-31' })).toHaveLength(
      2,
    );
    expect(await titles({ direction: 'in' })).toEqual(['Salary']);
    expect(await titles({ categoryId })).toEqual(['Market']);
    expect(await titles({ search: 'FRIEND' })).toEqual(['Cinema']);
    expect(await titles({ sort: 'amount', order: 'asc' })).toHaveLength(3);

    const { body } = await api()
      .get(url)
      .query({ page: 2, pageSize: 2 })
      .expect(200);
    expect(body).toMatchObject({ total: 3, page: 2, pageSize: 2 });
    expect(body.items).toHaveLength(1);
  });

  it('rejects invalid input', async () => {
    await add({ amount: '0.00' }).expect(400);
    await add({ amount: '1.234' }).expect(400);
    await add({ amount: 5 }).expect(400);
    await add({ bookedOn: '2026-02-30' }).expect(400);
    await add({ accountId: categoryId }).expect(400);
    await api().get(url).query({ pageSize: 101 }).expect(400);
  });

  it('keeps transactions when their category is deleted', async () => {
    const { body } = await add({ title: 'Snack', categoryId }).expect(201);
    await api().delete(`/api/categories/${categoryId}`).expect(204);

    const after = await api().get(`${url}/${body.id}`).expect(200);
    expect(after.body.categoryId).toBeNull();

    await api().delete(`${url}/${body.id}`).expect(204);
    await api().get(`${url}/${body.id}`).expect(404);
  });
});
