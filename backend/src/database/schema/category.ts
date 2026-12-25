import { randomUUIDv7 } from 'node:crypto';
import { sql } from 'drizzle-orm';
import {
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const CATEGORY_COLORS = [
  'red',
  'orange',
  'amber',
  'green',
  'teal',
  'blue',
  'violet',
  'pink',
  'slate',
] as const;

export type CategoryColor = (typeof CATEGORY_COLORS)[number];

export const categoryColor = pgEnum('category_color', CATEGORY_COLORS);

export const categories = pgTable(
  'categories',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => randomUUIDv7()),
    name: varchar('name', { length: 50 }).notNull(),
    color: categoryColor('color').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  // "Food" and "food" are the same category.
  (table) => [
    uniqueIndex('categories_name_lower_unique').on(sql`lower(${table.name})`),
  ],
);
