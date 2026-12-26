import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { Database } from '../src/database/database.js';
import { findSeedUser, seedDatabase } from '../src/database/seed-data.js';
import { ADA, GRACE, signIn } from './sign-in.js';
import { createTestApp } from './test-app.js';

describe('Seeder (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  it('needs a user who has signed in', async () => {
    await expect(findSeedUser(db)).rejects.toThrow('sign in');
  });

  it('gives the only user data once, which they see after sign-in', async () => {
    await signIn(app);
    const user = await findSeedUser(db);

    expect(await seedDatabase(db, user.id)).toBe(true);
    expect(await seedDatabase(db, user.id)).toBe(false);

    const ada = await signIn(app);
    const { body } = await ada.get('/api/transactions').expect(200);
    expect(body.total).toBeGreaterThan(0);
  });

  it('asks which user when there are several', async () => {
    const grace = await signIn(app, GRACE);

    await expect(findSeedUser(db)).rejects.toThrow('Several users');
    await expect(findSeedUser(db, 'eve@example.com')).rejects.toThrow();
    expect(await findSeedUser(db, ADA.email.toUpperCase())).toMatchObject({
      email: ADA.email,
    });

    const user = await findSeedUser(db, GRACE.email);
    expect(await seedDatabase(db, user.id)).toBe(true);
    await grace.get('/api/accounts').expect(200);
  });
});
