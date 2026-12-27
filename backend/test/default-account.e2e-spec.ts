import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { signIn, type Browser } from './sign-in.js';
import { createTestApp } from './test-app.js';

describe('Default account and start date (e2e)', () => {
  let app: INestApplication<App>;
  let ada: Browser;
  const url = '/api/transactions';
  const defaultAccount = {
    currency: 'EUR',
    currentBalance: '1000',
    openingDate: '2026-03-01',
  };
  const add = (fields: object) =>
    ada.post(url).send({
      title: 'Market',
      amount: '-40.00',
      bookedOn: '2026-03-10',
      ...fields,
    });
  const accounts = async () => (await ada.get('/api/accounts')).body;
  const addAccount = async (name: string, openingDate: string) => {
    const { body } = await ada
      .post('/api/accounts')
      .send({ name, currency: 'EUR', openingBalance: '500', openingDate })
      .expect(201);
    return body.id as string;
  };

  beforeEach(async () => {
    ({ app } = await createTestApp());
    ada = await signIn(app);
  });

  afterEach(async () => {
    await app.close();
  });

  it('creates the account with the first transaction, not before', async () => {
    expect(await accounts()).toEqual([]);

    const { body } = await add({ defaultAccount }).expect(201);

    expect(await accounts()).toMatchObject([
      {
        id: body.accountId,
        name: 'Main',
        currency: 'EUR',
        // 1040 - 40 = the current balance
        openingBalance: '1040.00',
        openingDate: '2026-03-01',
      },
    ]);
  });

  it('starts at the first transaction when that is older', async () => {
    await add({ defaultAccount, bookedOn: '2026-02-01' }).expect(201);

    expect(await accounts()).toMatchObject([
      { openingBalance: '1040.00', openingDate: '2026-02-01' },
    ]);
  });

  it("moves the start back for older data, keeping today's balance", async () => {
    const { body } = await add({ defaultAccount }).expect(201);
    const { accountId } = body;

    await add({ accountId, amount: '-5.00' }).expect(201);
    expect(await accounts()).toMatchObject([
      { openingBalance: '1040.00', openingDate: '2026-03-01' },
    ]);

    // Today: 1040 - 45 = 995 before, 840 - 45 + 200 = 995 after.
    await add({ accountId, amount: '200', bookedOn: '2026-01-15' }).expect(201);
    expect(await accounts()).toMatchObject([
      { openingBalance: '840.00', openingDate: '2026-01-15' },
    ]);
  });

  it('moves the start back when a transaction is changed', async () => {
    const first = await addAccount('First', '2026-03-01');
    const second = await addAccount('Second', '2026-03-05');
    const { body } = await add({ accountId: first }).expect(201);
    const patch = (fields: object) =>
      ada.patch(`${url}/${body.id}`).send(fields).expect(200);

    // Already part of the balance: only the date moves.
    await patch({ bookedOn: '2026-02-20' });
    // New to the other account: its opening balance absorbs it.
    await patch({ accountId: second });

    expect(await accounts()).toMatchObject([
      { openingBalance: '500.00', openingDate: '2026-02-20' },
      { openingBalance: '540.00', openingDate: '2026-02-20' },
    ]);
  });

  it('refuses a start after the first transaction', async () => {
    const id = await addAccount('Main', '2026-01-01');
    const patch = (fields: object) =>
      ada.patch(`/api/accounts/${id}`).send(fields);
    // Without transactions any date will do.
    await patch({ openingDate: '2026-04-01' }).expect(200);
    await add({ accountId: id, bookedOn: '2026-03-10' }).expect(201);
    await add({ accountId: id, bookedOn: '2026-03-20' }).expect(201);

    const { body } = await patch({
      name: 'Renamed',
      openingDate: '2026-03-11',
    }).expect(400);

    expect(body.message).toBe(
      "The opening date can't be later than 2026-03-10, the date of the account's first transaction",
    );
    // Nothing else of the refused change is saved.
    expect(await accounts()).toMatchObject([
      { name: 'Main', openingDate: '2026-03-10' },
    ]);
    await patch({ openingDate: '2026-03-10' }).expect(200);
    await patch({ openingDate: '2026-01-01' }).expect(200);
  });

  it('wants exactly one of accountId and defaultAccount', async () => {
    await add({}).expect(400);
    const accountId = await addAccount('Main', '2026-01-01');

    await add({ accountId, defaultAccount }).expect(400);
    // Only for the first account.
    await add({ defaultAccount }).expect(400);
  });

  it('saves nothing when the request is refused', async () => {
    await add({ defaultAccount: { currency: 'EUR' } }).expect(400);
    await add({ defaultAccount: [defaultAccount] }).expect(400);
    await add({
      defaultAccount: { ...defaultAccount, name: 'Mine' },
    }).expect(400);
    await add({
      defaultAccount,
      categoryId: '019a0000-0000-7000-8000-000000000000',
    }).expect(400);
    // The opening balance would not fit its column.
    await add({
      defaultAccount: {
        ...defaultAccount,
        currentBalance: '999999999999.99',
      },
    }).expect(400);

    expect(await accounts()).toEqual([]);
    const { body } = await ada.get(url).expect(200);
    expect(body.total).toBe(0);
  });
});
