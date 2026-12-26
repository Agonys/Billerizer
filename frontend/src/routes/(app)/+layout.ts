// Every page in (app) needs a session: without one the API answers 401 and the client leaves.
import { listAccounts } from '#lib/features/accounts/api.ts';
import { loadCurrentUser } from '#lib/features/auth/session.ts';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = async ({ fetch, depends }) => {
  depends('app:user');
  // The user first: it handles an email that may no longer use the app.
  const user = await loadCurrentUser(fetch);
  return { user, accounts: await listAccounts(fetch) };
};
