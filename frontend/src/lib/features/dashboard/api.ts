import type { Schemas } from '@billerizer/api-client';
import { api } from '#lib/shared/api/client.ts';
import { unwrap } from '#lib/shared/api/result.ts';

export type Range = Schemas['CategoryHistoryResponse']['range'];

export const RANGE_LABELS: Record<Range, string> = {
  month: 'This month',
  '1m': '1m',
  '3m': '3m',
  '6m': '6m',
  '1y': '1y',
  '3y': '3y',
  all: 'all',
};

/** The choices of a range switch. */
export const rangeOptions = (ranges: readonly Range[]) =>
  ranges.map((value) => ({ value, label: RANGE_LABELS[value] }));

// The most the API gives at once.
const PAGE_SIZE = 100;

/** `fetch` is the one SvelteKit passes to `load`. Without an account, all of them count. */
export async function loadSummary(fetch: typeof globalThis.fetch, accountId?: string) {
  const query = { accountId };

  return unwrap(await api.GET('/api/dashboard/summary', { fetch, params: { query } }));
}

export async function loadBalanceHistory(range: Range, accountId?: string) {
  const query = { range, accountId };

  return unwrap(await api.GET('/api/dashboard/balance-history', { params: { query } }));
}

export async function loadCategoryHistory(range: Range, accountId?: string) {
  const query = { range, accountId };

  return unwrap(await api.GET('/api/dashboard/category-history', { params: { query } }));
}

export async function loadCategoryDistribution(range: Range, accountId?: string) {
  const query = { range, accountId };

  return unwrap(await api.GET('/api/dashboard/category-distribution', { params: { query } }));
}

export async function loadMonthlyFlows(accountId?: string) {
  const query = { accountId };

  return unwrap(await api.GET('/api/dashboard/monthly-flows', { params: { query } }));
}

/** The recurring payments of a month, given as any day of it. They are of all accounts. */
export async function loadPaymentCalendar(date: string) {
  const query = { month: date.slice(0, 7) };

  return unwrap(await api.GET('/api/dashboard/calendar', { params: { query } }));
}

export async function loadDailyTotals(from: string, to: string, accountId?: string) {
  const query = { from, to, accountId };

  return unwrap(await api.GET('/api/dashboard/daily-totals', { params: { query } }));
}

interface Query {
  accountId?: string;
  from?: string;
  to?: string;
  direction?: 'in' | 'out';
}

async function loadPage(query: Query, page: number, pageSize: number) {
  const params = { query: { ...query, sort: 'bookedOn', order: 'desc', page, pageSize } as const };

  return unwrap(await api.GET('/api/transactions', { params }));
}

/** The newest ones. */
export async function listLatest(query: Query, count: number) {
  return (await loadPage(query, 1, count)).items;
}

/** Every one that matches, newest first. Give it dates, or it loads the whole history. */
export async function listAll(query: Query) {
  const first = await loadPage(query, 1, PAGE_SIZE);
  const pages = Math.ceil(first.total / PAGE_SIZE);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pages - 1) }, (_, index) =>
      loadPage(query, index + 2, PAGE_SIZE),
    ),
  );

  return [first, ...rest].flatMap(({ items }) => items);
}
