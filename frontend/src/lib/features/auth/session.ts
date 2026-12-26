import type { Schemas } from '@billerizer/api-client';
import { api, leaveFor, SIGN_IN_PATH } from '#lib/shared/api/client.ts';
import { ApiError, unwrap } from '#lib/shared/api/result.ts';

/** `fetch` is the one SvelteKit passes to `load`. */
export async function loadCurrentUser(
  fetch: typeof globalThis.fetch,
): Promise<Schemas['MeResponse']> {
  const result = await api.GET('/api/auth/me', { fetch });

  // The email was removed from the allowed list after this session began.
  if (result.response.status === 403) {
    return leaveFor(`${SIGN_IN_PATH}?error=email_not_allowed`);
  }

  return unwrap(result);
}

/** Leaves the app for Google's sign-in page. */
export async function startSignIn(): Promise<void> {
  const { url } = unwrap(await api.POST('/api/auth/sign-in'));
  location.assign(url);
}

export async function signOut(): Promise<void> {
  const result = await api.POST('/api/auth/sign-out');
  if (!result.response.ok) throw new ApiError(result.response.status, 'Could not sign out');

  location.assign(SIGN_IN_PATH);
}
