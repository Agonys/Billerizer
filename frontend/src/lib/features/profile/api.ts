import { api } from '#lib/shared/api/client.ts';
import { unwrap } from '#lib/shared/api/result.ts';

export async function updateDisplayName(displayName: string) {
  return unwrap(await api.PATCH('/api/auth/me', { body: { displayName } }));
}
