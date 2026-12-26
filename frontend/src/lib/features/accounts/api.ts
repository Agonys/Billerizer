import type { Schemas } from '@billerizer/api-client';
import { api } from '#lib/shared/api/client.ts';
import { unwrap } from '#lib/shared/api/result.ts';

/** `fetch` is the one SvelteKit passes to `load`. */
export async function listAccounts(fetch: typeof globalThis.fetch) {
  return unwrap(await api.GET('/api/accounts', { fetch }));
}

export async function createAccount(body: Schemas['CreateAccountDto']) {
  return unwrap(await api.POST('/api/accounts', { body }));
}

export async function updateAccount(id: string, body: Schemas['UpdateAccountDto']) {
  return unwrap(await api.PATCH('/api/accounts/{id}', { params: { path: { id } }, body }));
}
