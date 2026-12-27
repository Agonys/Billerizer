import { findSelectedAccount } from '#lib/features/accounts/selection.svelte.ts';
import { loadSummary } from '#lib/features/dashboard/api.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, parent }) => {
  const { accounts, summary } = await parent();
  const account = findSelectedAccount(accounts);
  // The layout's summary already covers all accounts.
  const accountSummary = account ? await loadSummary(fetch, account.id) : summary;

  return { selectedAccount: account, accountSummary };
};
