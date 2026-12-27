// Totals of different currencies are never added up, so the dashboard shows one at a time.
// The choice is kept in the browser.
import type { Schemas } from '@billerizer/api-client';

const STORAGE_KEY = 'billerizer.currency';

// There is no storage while the app is being built.
let chosen = $state(globalThis.localStorage?.getItem(STORAGE_KEY) ?? '');

export function selectCurrency(currency: string): void {
  chosen = currency;
  localStorage.setItem(STORAGE_KEY, currency);
}

/** The chosen one, else the one used most this year. Undefined without accounts. */
export function findCurrency(summary: Schemas['SummaryResponse']) {
  const { currencies } = summary;
  const busiest = currencies.toSorted((a, b) => b.transactionsThisYear - a.transactionsThisYear)[0];

  return currencies.find(({ currency }) => currency === chosen) ?? busiest;
}
