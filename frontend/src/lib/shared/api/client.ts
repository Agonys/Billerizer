import { createApiClient } from '@billerizer/api-client';

export const SIGN_IN_PATH = '/sign-in';

/**
 * Leaves the app with a full page load, so nothing of the ended session stays in memory. It never
 * resolves: the caller must not go on, or an error would flash before the new page is there.
 */
export function leaveFor(url: string): Promise<never> {
  location.assign(url);
  return new Promise<never>(() => {});
}

/** The API client every feature calls. The paths already start with /api. */
export const api = createApiClient();

api.use({
  onResponse({ response }) {
    if (response.status === 401) return leaveFor(SIGN_IN_PATH);
    return undefined;
  },
});
