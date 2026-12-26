import { ApiError } from './result.ts';

/** Why saving failed: in the API's words if it answered, else `fallback`. */
export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}
