import type { Response } from 'express';

/** Passes on the cookies that the auth library wants to set. */
export function setCookies(from: Headers, response: Response) {
  for (const cookie of from.getSetCookie()) {
    response.append('Set-Cookie', cookie);
  }
}
