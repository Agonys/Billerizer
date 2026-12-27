import { sql, type SQL } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { accounts } from '../database/schema/account.js';
import { transactions } from '../database/schema/transaction.js';

// The dashboard queries are raw SQL: CTEs, window functions and grouping sets
// read better that way. Dates and numbers are cast to text, so that they arrive
// as strings.

/** Whose data to add up. */
export interface Scope {
  userId: string;
  accountId?: string;
}

export const ownAccounts = ({ userId, accountId }: Scope) =>
  sql`${accounts.userId} = ${userId}
    ${accountId ? sql`and ${accounts.id} = ${accountId}` : sql``}`;

/** Joins the user's transactions to their accounts. */
export const ownTransactions = ({ userId }: Scope) =>
  sql`${transactions.accountId} = ${accounts.id}
    and ${transactions.userId} = ${userId}`;

/** Runs a raw query. `T` describes its rows, which nothing checks. */
export async function rows<T>(db: Database, query: SQL): Promise<T[]> {
  const result = await db.execute<Record<string, unknown>>(query);
  return result.rows as T[];
}
