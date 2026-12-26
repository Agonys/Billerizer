import { redirect } from '@sveltejs/kit';
import { findSelectedAccount } from '#lib/features/accounts/selection.svelte.ts';
import { listCategories } from '#lib/features/categories/api.ts';
import { listTransactions } from '#lib/features/transactions/api.ts';
import { listHref, PAGE_SIZE, parseFilters } from '#lib/features/transactions/filters.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url, parent }) => {
  const { accounts } = await parent();
  const filters = parseFilters(url.searchParams);
  const account = findSelectedAccount(accounts);
  const [transactions, categories] = await Promise.all([
    listTransactions(fetch, filters, account?.id),
    listCategories(fetch),
  ]);

  // Deleting the last row of the last page leaves a page that is no longer there.
  const lastPage = Math.max(1, Math.ceil(transactions.total / PAGE_SIZE));
  if (filters.page > lastPage) redirect(307, listHref({ ...filters, page: lastPage }));

  return { filters, selectedAccount: account, transactions, categories };
};
