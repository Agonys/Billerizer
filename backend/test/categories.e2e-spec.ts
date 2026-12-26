import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { signIn, type Browser } from './sign-in.js';
import { createTestApp } from './test-app.js';

describe('Categories (e2e)', () => {
  let app: INestApplication<App>;
  const url = '/api/categories';
  let browser: Browser;
  const api = () => browser;
  const create = (name: string, color = 'green') =>
    api().post(url).send({ name, color });

  beforeAll(async () => {
    ({ app } = await createTestApp());
    browser = await signIn(app);
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates, reads, updates and deletes a category', async () => {
    const { body } = await create('  Groceries  ').expect(201);
    expect(body).toMatchObject({ name: 'Groceries', color: 'green' });

    await api().get(`${url}/${body.id}`).expect(200);
    const updated = await api()
      .patch(`${url}/${body.id}`)
      .send({ color: 'blue' })
      .expect(200);
    expect(updated.body).toMatchObject({ name: 'Groceries', color: 'blue' });

    await api().delete(`${url}/${body.id}`).expect(204);
    await api().get(`${url}/${body.id}`).expect(404);
    await api().delete(`${url}/${body.id}`).expect(404);
  });

  it('rejects duplicate names regardless of case', async () => {
    await create('Rent').expect(201);
    await create('rent').expect(409);

    const other = await create('Travel').expect(201);
    await api()
      .patch(`${url}/${other.body.id}`)
      .send({ name: 'RENT' })
      .expect(409);
  });

  it('searches by name and treats wildcards literally', async () => {
    await create('Utilities').expect(201);

    const found = await api().get(url).query({ search: 'TILI' }).expect(200);
    expect(found.body).toHaveLength(1);
    const none = await api().get(url).query({ search: '%' }).expect(200);
    expect(none.body).toHaveLength(0);
  });

  it('rejects invalid input', async () => {
    await create('   ').expect(400);
    await create('x'.repeat(51)).expect(400);
    await create('Fun', 'magenta').expect(400);
    await api()
      .post(url)
      .send({ name: 'Fun', color: 'red', id: '1' })
      .expect(400);
    await api().get(`${url}/not-a-uuid`).expect(400);

    const { body } = await create('Health').expect(201);
    await api().patch(`${url}/${body.id}`).send({ name: null }).expect(400);
    await api().patch(`${url}/${body.id}`).send({}).expect(400);
  });
});
