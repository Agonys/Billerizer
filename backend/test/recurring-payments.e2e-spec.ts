import { INestApplication } from '@nestjs/common';
import { recurringPayments } from '../src/database/schema/recurring-payment.js';
import type { Database } from '../src/database/database.js';
import { App } from 'supertest/types.js';
import { GRACE, openBrowser, signIn, type Browser } from './sign-in.js';
import { createTestApp } from './test-app.js';

describe('Recurring payments (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let ada: Browser;
  let grace: Browser;
  let euros: string;
  let zloty: string;
  let home: string;
  let graces: string;

  const create = async (path: string, body: object, user = ada) => {
    const response = await user.post(`/api/${path}`).send(body).expect(201);
    return response.body.id as string;
  };
  const rent = () => ({
    name: 'Rent',
    categoryId: home,
    currency: 'EUR',
    expectedAmount: '-950.00',
    dayOfMonth: 31,
  });
  const account = (name: string, currency: string) =>
    create('accounts', {
      name,
      currency,
      openingBalance: '0',
      openingDate: '2026-01-01',
    });
  const spend = (accountId: string, amount: string, bookedOn: string) =>
    create('transactions', {
      accountId,
      categoryId: home,
      title: 'Landlord',
      amount,
      bookedOn,
    });
  const calendar = async (month: string, user = ada) => {
    const { body } = await user
      .get('/api/dashboard/calendar')
      .query({ month })
      .expect(200);
    return body;
  };

  beforeAll(async () => {
    // Only the date is faked: timers and the database keep running.
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date('2026-06-15T12:00:00Z'),
    });
    ({ app, db } = await createTestApp());
    ada = await signIn(app);
    grace = await signIn(app, GRACE);
    euros = await account('Main', 'EUR');
    zloty = await account('Zloty', 'PLN');
    home = await create('categories', { name: 'Home', color: 'violet' });
    graces = await create(
      'categories',
      { name: 'Home', color: 'violet' },
      grace,
    );
  });

  afterAll(async () => {
    vi.useRealTimers();
    await app.close();
  });

  it('creates, lists, changes and deletes a payment', async () => {
    const created = await ada
      .post('/api/recurring-payments')
      .send({ ...rent(), name: '  Rent  ' })
      .expect(201);
    expect(created.body).toMatchObject({ ...rent(), isActive: true });
    const url = `/api/recurring-payments/${created.body.id}`;

    const list = await ada.get('/api/recurring-payments').expect(200);
    expect(list.body).toEqual([created.body]);

    const changed = await ada
      .patch(url)
      .send({ expectedAmount: '-960', dayOfMonth: 5, isActive: false })
      .expect(200);
    expect(changed.body).toMatchObject({
      name: 'Rent',
      expectedAmount: '-960.00',
      dayOfMonth: 5,
      isActive: false,
    });
    expect((await ada.get(url).expect(200)).body).toEqual(changed.body);

    await ada.delete(url).expect(204);
    await ada.get(url).expect(404);
    await ada.delete(url).expect(404);
  });

  it.each([
    { name: '' },
    { categoryId: null },
    { currency: 'eur' },
    { expectedAmount: '950.00' },
    { expectedAmount: '-0.00' },
    { expectedAmount: -950 },
    { dayOfMonth: 0 },
    { dayOfMonth: 32 },
    { dayOfMonth: 1.5 },
    { userId: 'someone' },
  ])('refuses %o', async (fields) => {
    await ada
      .post('/api/recurring-payments')
      .send({ ...rent(), ...fields })
      .expect(400);
  });

  it('refuses a request without a session', async () => {
    await openBrowser(app).get('/api/recurring-payments').expect(401);
    await openBrowser(app)
      .get('/api/dashboard/calendar')
      .query({ month: '2026-06' })
      .expect(401);
  });

  it.each(['2026-13', '2026-6', '2026-06-01', undefined])(
    'refuses the month %s',
    async (month) => {
      await ada
        .get('/api/dashboard/calendar')
        .query(month ? { month } : {})
        .expect(400);
    },
  );

  it("keeps each user's payments apart", async () => {
    const id = await create('recurring-payments', rent());
    const url = `/api/recurring-payments/${id}`;

    expect(
      (await grace.get('/api/recurring-payments').expect(200)).body,
    ).toEqual([]);
    expect((await calendar('2026-06', grace)).payments).toEqual([]);
    await grace.get(url).expect(404);
    await grace.patch(url).send({ name: 'Mine' }).expect(404);
    await grace.delete(url).expect(404);
    // Another user's category counts as missing.
    await ada.patch(url).send({ categoryId: graces }).expect(400);
    await ada
      .post('/api/recurring-payments')
      .send({ ...rent(), categoryId: graces })
      .expect(400);
    await ada.delete(url).expect(204);
  });

  it('tells what is paid, upcoming and overdue', async () => {
    const paidId = await create('recurring-payments', rent());
    await create('recurring-payments', {
      ...rent(),
      name: 'Power',
      expectedAmount: '-70.00',
      dayOfMonth: 10,
    });
    await create('recurring-payments', {
      ...rent(),
      name: 'Water',
      currency: 'PLN',
      expectedAmount: '-40.00',
      dayOfMonth: 20,
    });
    // The database sets the real time, which the faked date here is before.
    await db
      .update(recurringPayments)
      .set({ createdAt: new Date('2026-06-01T12:00:00Z') });
    // Right amount, wrong currency for the rent.
    await spend(zloty, '-950.00', '2026-06-30');
    const transaction = await spend(euros, '-955.00', '2026-07-02');

    const june = await calendar('2026-06');

    expect(june).toMatchObject({
      month: '2026-06',
      payments: [
        { name: 'Power', dueOn: '2026-06-10', status: 'overdue' },
        { name: 'Water', dueOn: '2026-06-20', status: 'upcoming' },
        {
          paymentId: paidId,
          dueOn: '2026-06-30',
          status: 'paid',
          transaction: { id: transaction, amount: '-955.00' },
        },
      ],
      totals: [
        {
          currency: 'EUR',
          paid: '-955.00',
          upcoming: '0.00',
          overdue: '-70.00',
        },
        { currency: 'PLN', paid: '0.00', upcoming: '-40.00', overdue: '0.00' },
      ],
    });
    // The same transaction pays nothing in the next month.
    expect((await calendar('2026-07')).payments).toMatchObject([
      { status: 'upcoming', transaction: null },
      { status: 'upcoming', transaction: null },
      { status: 'upcoming', transaction: null },
    ]);
  });

  it('leaves an inactive payment out of the calendar', async () => {
    const [first] = (await ada.get('/api/recurring-payments').expect(200)).body;
    await ada
      .patch(`/api/recurring-payments/${first.id}`)
      .send({ isActive: false })
      .expect(200);

    const { payments } = await calendar('2026-06');
    expect(payments).toHaveLength(2);
    expect(payments).not.toContainEqual(
      expect.objectContaining({ paymentId: first.id }),
    );
  });

  it('keeps a payment matching when its category is deleted', async () => {
    await ada.delete(`/api/categories/${home}`).expect(204);

    const { body } = await ada.get('/api/recurring-payments').expect(200);
    expect(body).toMatchObject([
      { categoryId: null },
      { categoryId: null },
      { categoryId: null },
    ]);
    expect((await calendar('2026-06')).payments).toContainEqual(
      expect.objectContaining({ name: 'Rent', status: 'paid' }),
    );
  });
});
