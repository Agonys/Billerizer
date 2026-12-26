import { redirect } from '@sveltejs/kit';
import { listImports, PAGE_SIZE } from '#lib/features/imports/api.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, url }) => {
  const page = Math.max(1, Math.floor(Number(url.searchParams.get('page'))) || 1);
  const imports = await listImports(fetch, page);

  // Undoing the last import of the last page leaves a page that is no longer there.
  const lastPage = Math.max(1, Math.ceil(imports.total / PAGE_SIZE));
  if (page > lastPage) redirect(307, `/import?page=${lastPage}`);

  return { page, imports };
};
