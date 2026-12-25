import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

/** Starts a throwaway Postgres, so tests never touch the dev database. */
export default async function setup() {
  const container = await new PostgreSqlContainer('postgres:17').start();
  process.env.DATABASE_URL = container.getConnectionUri();

  const db = drizzle(process.env.DATABASE_URL);
  await migrate(db, { migrationsFolder: './drizzle' });
  await db.$client.end();

  return async () => {
    await container.stop();
  };
}
