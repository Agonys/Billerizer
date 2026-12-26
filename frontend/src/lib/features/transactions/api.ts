import type { Schemas } from '@billerizer/api-client';
import { api } from '#lib/shared/api/client.ts';
import { unwrap } from '#lib/shared/api/result.ts';
import { type Filters, PAGE_SIZE } from './filters.ts';

/** `fetch` is the one SvelteKit passes to `load`. Without an account, all are listed. */
export async function listTransactions(
  fetch: typeof globalThis.fetch,
  filters: Filters,
  accountId?: string,
) {
  const { from, to, categoryId, direction, search, sort, order, page } = filters;
  // An empty filter is left out: the API would refuse an empty date or id.
  const query = {
    accountId,
    from: from || undefined,
    to: to || undefined,
    categoryId: categoryId || undefined,
    direction: direction || undefined,
    search: search || undefined,
    sort,
    order,
    page,
    pageSize: PAGE_SIZE,
  };

  return unwrap(await api.GET('/api/transactions', { fetch, params: { query } }));
}

export async function createTransaction(body: Schemas['CreateTransactionDto']) {
  return unwrap(await api.POST('/api/transactions', { body }));
}

export async function updateTransaction(id: string, body: Schemas['UpdateTransactionDto']) {
  return unwrap(await api.PATCH('/api/transactions/{id}', { params: { path: { id } }, body }));
}

export async function deleteTransaction(id: string) {
  unwrap(await api.DELETE('/api/transactions/{id}', { params: { path: { id } } }));
}
