import type { Schemas } from '@billerizer/api-client';
import { api } from '#lib/shared/api/client.ts';
import { unwrap } from '#lib/shared/api/result.ts';

/** `fetch` is the one SvelteKit passes to `load`. */
export async function listCategories(fetch: typeof globalThis.fetch, search = '') {
  const query = search ? { search } : {};
  return unwrap(await api.GET('/api/categories', { fetch, params: { query } }));
}

export async function createCategory(body: Schemas['CreateCategoryDto']) {
  return unwrap(await api.POST('/api/categories', { body }));
}

export async function updateCategory(id: string, body: Schemas['UpdateCategoryDto']) {
  return unwrap(await api.PATCH('/api/categories/{id}', { params: { path: { id } }, body }));
}

export async function deleteCategory(id: string) {
  unwrap(await api.DELETE('/api/categories/{id}', { params: { path: { id } } }));
}
