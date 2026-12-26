import { and, eq, gt, gte, ilike, lt, lte, or, type SQL } from 'drizzle-orm';
import { containsPattern } from '../common/search.js';
import { transactions } from '../database/schema/transaction.js';
import type { ListTransactionsQuery } from './transaction-query.dto.js';

export function transactionFilter(
  userId: string,
  query: ListTransactionsQuery,
): SQL | undefined {
  const { from, to, accountId, categoryId, direction, search } = query;
  const pattern = search ? containsPattern(search) : undefined;

  return and(
    eq(transactions.userId, userId),
    from ? gte(transactions.bookedOn, from) : undefined,
    to ? lte(transactions.bookedOn, to) : undefined,
    accountId ? eq(transactions.accountId, accountId) : undefined,
    categoryId ? eq(transactions.categoryId, categoryId) : undefined,
    direction === 'in' ? gt(transactions.amount, '0') : undefined,
    direction === 'out' ? lt(transactions.amount, '0') : undefined,
    pattern
      ? or(
          ilike(transactions.title, pattern),
          ilike(transactions.description, pattern),
        )
      : undefined,
  );
}
