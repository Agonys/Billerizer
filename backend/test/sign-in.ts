import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';

export const ORIGIN = 'http://localhost:3000';

export interface GoogleProfile {
  sub: string;
  email: string;
  name: string;
  picture: string;
  /** Google's claim, true unless a test says otherwise. */
  email_verified?: boolean;
}

export const ADA: GoogleProfile = {
  sub: 'google-ada',
  email: 'ada@example.com',
  name: 'Ada',
  picture: 'https://example.com/ada.png',
};

export const GRACE: GoogleProfile = {
  sub: 'google-grace',
  email: 'grace@example.com',
  name: 'Grace',
  picture: 'https://example.com/grace.png',
};

/** Keeps cookies and sends the Origin header, like a browser on our page. */
export function openBrowser(app: INestApplication<App>) {
  return request.agent(app.getHttpServer()).set('Origin', ORIGIN);
}

export type Browser = ReturnType<typeof openBrowser>;

/**
 * Stands in for Google's token endpoint, the only call the server makes to
 * Google. The token is unsigned: it comes straight from Google over TLS, so
 * the server does not check a signature.
 */
function answerAsGoogle(profile: GoogleProfile) {
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const idToken = [
    encode({ alg: 'RS256' }),
    encode({ email_verified: true, ...profile }),
    'signature',
  ].join('.');

  vi.stubGlobal('fetch', async (input: string | URL | Request) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url !== 'https://oauth2.googleapis.com/token') {
      throw new Error(`Unexpected request to ${url}`);
    }
    return Response.json({
      access_token: 'access-token',
      refresh_token: 'refresh-token',
      id_token: idToken,
      token_type: 'Bearer',
      expires_in: 3600,
    });
  });
}

/** Starts a sign-in and comes back from Google with `profile`. */
export async function returnFromGoogle(
  browser: Browser,
  profile: GoogleProfile,
): Promise<request.Response> {
  const { body } = await browser.post('/api/auth/sign-in').expect(200);
  const state = new URL(body.url).searchParams.get('state');

  answerAsGoogle(profile);
  try {
    return await browser
      .get('/api/auth/callback/google')
      .query({ code: 'code', state });
  } finally {
    vi.unstubAllGlobals();
  }
}

export async function signIn(app: INestApplication<App>, profile = ADA) {
  const browser = openBrowser(app);
  const response = await returnFromGoogle(browser, profile);
  expect(response.headers.location).toBe(`${ORIGIN}/`);
  return browser;
}
