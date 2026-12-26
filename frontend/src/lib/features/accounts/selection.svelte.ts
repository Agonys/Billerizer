// The account being looked at, or all of them. It is kept in the browser to survive a reload.
import type { Schemas } from '@billerizer/api-client';

const STORAGE_KEY = 'billerizer.account';

// There is no storage while the app is being built.
let selectedId = $state(globalThis.localStorage?.getItem(STORAGE_KEY) ?? '');

/** `''` means all accounts. */
export function selectAccount(id: string): void {
  selectedId = id;
  localStorage.setItem(STORAGE_KEY, id);
}

/** Undefined for all accounts, also when the stored one isn't among this user's. */
export function findSelectedAccount(accounts: Schemas['AccountResponse'][]) {
  return accounts.find((account) => account.id === selectedId);
}
