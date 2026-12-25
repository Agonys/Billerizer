import { drizzle } from 'drizzle-orm/node-postgres';
import { seedDatabase } from './seed-data.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');
if (process.env.NODE_ENV === 'production') {
  throw new Error('Refusing to seed a production database');
}

const db = drizzle(url);
const isSeeded = await seedDatabase(db);
await db.$client.end();
console.log(isSeeded ? 'Seeded.' : 'Skipped: the database already has data.');
