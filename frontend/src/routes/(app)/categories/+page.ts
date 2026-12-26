import { listCategories } from '#lib/features/categories/api.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => {
  const search = url.searchParams.get('search') ?? '';
  return { search, categories: await listCategories(fetch, search) };
};
