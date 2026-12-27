// Every page in (app) needs a session: without one the API answers 401 and the client leaves.
// What the sidebar and the dialog for a new transaction show is loaded here, for every page.
// `refreshAll()` after a change loads it again, so the balances stay right.
import { listAccounts } from '#lib/features/accounts/api.ts';
import { loadCurrentUser } from '#lib/features/auth/session.ts';
import { listCategories } from '#lib/features/categories/api.ts';
import { loadSummary } from '#lib/features/dashboard/api.ts';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = async ({ fetch, depends }) => {
  depends('app:user');
  // The user first: it handles an email that may no longer use the app.
  const user = await loadCurrentUser(fetch);
  const [accounts, summary, categories] = await Promise.all([
    listAccounts(fetch),
    loadSummary(fetch),
    listCategories(fetch),
  ]);

  return { user, accounts, summary, categories };
};
