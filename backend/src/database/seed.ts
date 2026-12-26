import { drizzle } from 'drizzle-orm/node-postgres';
import { findSeedUser, seedDatabase } from './seed-data.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');
if (process.env.NODE_ENV === 'production') {
  throw new Error('Refusing to seed a production database');
}

const db = drizzle(url);
try {
  const user = await findSeedUser(db, process.argv[2]);
  const isSeeded = await seedDatabase(db, user.id);
  console.log(
    isSeeded
      ? `Seeded ${user.email}.`
      : `Skipped: ${user.email} already has data.`,
  );
} finally {
  await db.$client.end();
}
