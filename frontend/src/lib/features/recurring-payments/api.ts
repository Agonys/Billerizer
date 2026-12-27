import type { Schemas } from '@billerizer/api-client';
import { api } from '#lib/shared/api/client.ts';
import { unwrap } from '#lib/shared/api/result.ts';

/** `fetch` is the one SvelteKit passes to `load`. */
export async function listPayments(fetch: typeof globalThis.fetch) {
  return unwrap(await api.GET('/api/recurring-payments', { fetch }));
}

export async function createPayment(body: Schemas['CreateRecurringPaymentDto']) {
  return unwrap(await api.POST('/api/recurring-payments', { body }));
}

export async function updatePayment(id: string, body: Schemas['UpdateRecurringPaymentDto']) {
  return unwrap(
    await api.PATCH('/api/recurring-payments/{id}', { params: { path: { id } }, body }),
  );
}

export async function deletePayment(id: string) {
  unwrap(await api.DELETE('/api/recurring-payments/{id}', { params: { path: { id } } }));
}
