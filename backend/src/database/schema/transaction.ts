import { randomUUIDv7 } from 'node:crypto';
import {
  date,
  index,
  numeric,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  char,
  varchar,
} from 'drizzle-orm/pg-core';
import { users } from './user.js';
import { accounts } from './account.js';
import { categories } from './category.js';
import { importBatches } from './import-batch.js';

export const TRANSACTION_SOURCES = ['manual', 'import'] as const;

export type TransactionSource = (typeof TRANSACTION_SOURCES)[number];

export const transactionSource = pgEnum(
  'transaction_source',
  TRANSACTION_SOURCES,
);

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
    source: transactionSource('source').notNull().default('manual'),
    importBatchId: uuid('import_batch_id').references(() => importBatches.id, {
      onDelete: 'restrict',
    }),
    // Identifies an imported operation, so that it is not added twice.
    externalHash: char('external_hash', { length: 64 }),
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
    index('transactions_import_batch_idx').on(table.importBatchId),
    // Manual transactions have no hash, and nulls are never equal.
    uniqueIndex('transactions_user_account_hash_unique').on(
      table.userId,
      table.accountId,
      table.externalHash,
    ),
  ],
);
