import { randomBytes } from 'node:crypto';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

/** Starts a throwaway Postgres, so tests never touch the dev database. */
export default async function setup() {
  // Dummy values: the tests stand in for Google (see sign-in.ts).
  process.env.APP_URL = 'http://localhost:3000';
  process.env.AUTH_SECRET = randomBytes(32).toString('base64');
  process.env.GOOGLE_CLIENT_ID = 'test-client-id';
  process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret';
  process.env.ALLOWED_EMAILS = ' Ada@Example.com , grace@example.com ';

  const container = await new PostgreSqlContainer('postgres:17').start();
  process.env.DATABASE_URL = container.getConnectionUri();

  const db = drizzle(process.env.DATABASE_URL);
  await migrate(db, { migrationsFolder: './drizzle' });
  await db.$client.end();

  return async () => {
    await container.stop();
  };
}
