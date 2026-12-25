import { INestApplication } from '@nestjs/common';
import { Database } from '../src/database/database.js';
import { seedDatabase } from '../src/database/seed-data.js';
import { createTestApp } from './test-app.js';

describe('Seeder (e2e)', () => {
  let app: INestApplication;
  let db: Database;

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  it('fills an empty database once', async () => {
    expect(await seedDatabase(db)).toBe(true);
    expect(await seedDatabase(db)).toBe(false);
  });
});
