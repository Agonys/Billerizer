import { randomUUIDv7 } from 'node:crypto';
import { sql } from 'drizzle-orm';
import {
  char,
  date,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { users } from './user.js';

export const accounts = pgTable(
  'accounts',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => randomUUIDv7()),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    name: varchar('name', { length: 50 }).notNull(),
    currency: char('currency', { length: 3 }).notNull(),
    openingBalance: numeric('opening_balance', {
      precision: 14,
      scale: 2,
    }).notNull(),
    openingDate: date('opening_date').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('accounts_user_name_lower_unique').on(
      table.userId,
      sql`lower(${table.name})`,
    ),
  ],
);
