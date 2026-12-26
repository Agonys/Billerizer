import { randomUUIDv7 } from 'node:crypto';
import {
  date,
  index,
  integer,
  numeric,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { accounts } from './account.js';
import { users } from './user.js';

/** One imported file. The file itself is never stored. */
export const importBatches = pgTable(
  'import_batches',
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
    bankSchema: varchar('bank_schema', { length: 50 }).notNull(),
    fileName: varchar('file_name', { length: 255 }).notNull(),
    importedAt: timestamp('imported_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    importedCount: integer('imported_count').notNull().default(0),
    duplicateCount: integer('duplicate_count').notNull().default(0),
    skippedCount: integer('skipped_count').notNull().default(0),
    // For undo, set only when the batch moved the account's start: what the
    // opening balance absorbed, and the start date before and after.
    absorbedAmount: numeric('absorbed_amount', { precision: 14, scale: 2 }),
    previousOpeningDate: date('previous_opening_date'),
    openingDate: date('opening_date'),
  },
  (table) => [
    index('import_batches_user_imported_at_idx').on(
      table.userId,
      table.importedAt,
    ),
  ],
);
