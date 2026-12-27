import { listPayments } from '#lib/features/recurring-payments/api.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => ({ payments: await listPayments(fetch) });
