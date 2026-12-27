import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getDrizzleToken } from '@nestjs/drizzle';
import { sql } from 'drizzle-orm';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import type { Database } from '../src/database/database.js';

/** Boots the real app, on an emptied test database unless told to keep it. */
export async function createTestApp({ keepData = false } = {}) {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app: INestApplication<App> = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();

  const db = app.get<Database>(getDrizzleToken());
  if (!keepData) {
    await db.execute(sql`
      truncate recurring_payments, transactions, import_batches, accounts, categories,
        users, sessions, user_identities, verifications
    `);
  }

  return { app, db };
}
