import { randomUUIDv7 } from 'node:crypto';
import {
  date,
  index,
  numeric,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { users } from './user.js';
import { accounts } from './account.js';
import { categories } from './category.js';

export const transactions = pgTable(
  'transactions',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => randomUUIDv7()),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'restrict' }),
    // Deleting a category keeps its transactions, uncategorised.
    categoryId: uuid('category_id').references(() => categories.id, {
      onDelete: 'set null',
    }),
    title: varchar('title', { length: 200 }).notNull(),
    description: varchar('description', { length: 1000 }),
    amount: numeric('amount', { precision: 14, scale: 2 }).notNull(),
    bookedOn: date('booked_on').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('transactions_user_booked_on_idx').on(table.userId, table.bookedOn),
    index('transactions_account_booked_on_idx').on(
      table.accountId,
      table.bookedOn,
    ),
    index('transactions_category_idx').on(table.categoryId),
  ],
);
