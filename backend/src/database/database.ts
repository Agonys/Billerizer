import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

export type Database = NodePgDatabase;

/** What `db.transaction` passes to its callback. */
export type DatabaseTransaction = Parameters<
  Parameters<Database['transaction']>[0]
>[0];
