import { randomUUIDv7 } from 'node:crypto';
import { sql } from 'drizzle-orm';
import {
  boolean,
  char,
  check,
  index,
  numeric,
  pgTable,
  smallint,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { categories } from './category.js';
import { users } from './user.js';

/** A bill that is due every month. */
export const recurringPayments = pgTable(
  'recurring_payments',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => randomUUIDv7()),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    name: varchar('name', { length: 50 }).notNull(),
    // Deleting the category leaves its transactions uncategorised too, so the
    // payment still finds them.
    categoryId: uuid('category_id').references(() => categories.id, {
      onDelete: 'set null',
    }),
    currency: char('currency', { length: 3 }).notNull(),
    // Money out, so negative, as in transactions.
    expectedAmount: numeric('expected_amount', {
      precision: 14,
      scale: 2,
    }).notNull(),
    // A month without this day uses its last one.
    dayOfMonth: smallint('day_of_month').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('recurring_payments_user_idx').on(table.userId),
    check('recurring_payments_amount_check', sql`${table.expectedAmount} < 0`),
    check(
      'recurring_payments_day_check',
      sql`${table.dayOfMonth} between 1 and 31`,
    ),
  ],
);
