import { api } from '#lib/shared/api/client.ts';
import { ApiError, unwrap } from '#lib/shared/api/result.ts';

export const PAGE_SIZE = 10;

/** `fetch` is the one SvelteKit passes to `load`. The newest import comes first. */
export async function listImports(fetch: typeof globalThis.fetch, page: number) {
  const query = { page, pageSize: PAGE_SIZE };

  return unwrap(await api.GET('/api/imports', { fetch, params: { query } }));
}

export async function importFile(file: File, accountId: string) {
  const form = new FormData();
  form.append('accountId', accountId);
  form.append('file', file);

  return unwrap(
    await api.POST('/api/imports', {
      // The generated type calls the file a string, so the form is sent in place of this body.
      body: { file: file.name, accountId },
      bodySerializer: () => form,
    }),
  );
}

export async function undoImport(id: string) {
  const result = await api.DELETE('/api/imports/{id}', { params: { path: { id } } });
  // Already undone, say in another tab: that is what was asked for.
  if (result.response.status === 404) return;
  if (result.response.status >= 500) {
    throw new ApiError(result.response.status, 'The server could not undo the import. Try again.');
  }

  unwrap(result);
}
