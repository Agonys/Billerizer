import { INestApplication } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { sessions } from '../src/database/schema/session.js';
import { userIdentities } from '../src/database/schema/user-identity.js';
import { users } from '../src/database/schema/user.js';
import {
  ADA,
  openBrowser,
  ORIGIN,
  returnFromGoogle,
  signIn,
} from './sign-in.js';
import { createTestApp } from './test-app.js';

describe('Sign-in (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  const anonymous = () => request(app.getHttpServer());

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  it('asks Google for the identity only', async () => {
    const response = await openBrowser(app)
      .post('/api/auth/sign-in')
      .expect(200);

    const url = new URL(response.body.url);
    expect(url.origin).toBe('https://accounts.google.com');
    expect(url.searchParams.get('redirect_uri')).toBe(
      `${ORIGIN}/api/auth/callback/google`,
    );
    expect(url.searchParams.get('scope')?.split(' ').sort()).toEqual([
      'email',
      'openid',
      'profile',
    ]);
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
  });

  it('creates the user once and keeps the session in the database', async () => {
    const browser = openBrowser(app);
    const callback = await returnFromGoogle(browser, ADA);

    expect(callback.status).toBe(302);
    expect(callback.headers.location).toBe(`${ORIGIN}/api/auth/me`);
    const cookie = String(callback.headers['set-cookie']);
    expect(cookie).toMatch(/billerizer\.session_token=[^,]+HttpOnly/);
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).not.toContain('Secure');

    const me = await browser.get('/api/auth/me').expect(200);
    expect(me.body).toEqual({
      id: expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-7/),
      email: ADA.email,
      displayName: ADA.name,
      avatarUrl: ADA.picture,
    });

    await signIn(app);
    expect(await db.select().from(users)).toMatchObject([
      { id: me.body.id, googleId: ADA.sub },
    ]);
    expect(await db.select().from(sessions)).toHaveLength(2);
    // Google's tokens are not kept.
    expect(await db.select().from(userIdentities)).toMatchObject([
      {
        accountId: ADA.sub,
        accessToken: null,
        refreshToken: null,
        idToken: null,
      },
    ]);
  });

  it('refuses another Google account with the email of a user', async () => {
    await signIn(app);

    const browser = openBrowser(app);
    const callback = await returnFromGoogle(browser, {
      ...ADA,
      sub: 'google-impostor',
    });

    expect(callback.status).toBe(401);
    await browser.get('/api/auth/me').expect(401);
  });

  it('rejects a callback that this browser did not start', async () => {
    const { body } = await openBrowser(app).post('/api/auth/sign-in');
    const state = new URL(body.url).searchParams.get('state');

    await openBrowser(app)
      .get('/api/auth/callback/google')
      .query({ code: 'code', state })
      .expect(401);
  });

  it('answers 401 without a session', async () => {
    await anonymous().get('/api/auth/me').expect(401);
    await anonymous().get('/api/accounts').expect(401);
    await anonymous().get('/api/categories').expect(401);
    await anonymous().get('/api/transactions').expect(401);
    await anonymous()
      .post('/api/categories')
      .set('Origin', ORIGIN)
      .send({ name: 'Food', color: 'green' })
      .expect(401);
    await anonymous()
      .post('/api/auth/sign-out')
      .set('Origin', ORIGIN)
      .expect(401);
    await anonymous()
      .get('/api/accounts')
      .set('Cookie', 'billerizer.session_token=made-up')
      .expect(401);
  });

  it('has no password sign-in or other library routes', async () => {
    for (const path of ['sign-in/email', 'sign-up/email', 'update-user']) {
      await anonymous()
        .post(`/api/auth/${path}`)
        .set('Origin', ORIGIN)
        .expect(404);
    }
  });

  it('ends the session on sign-out, also for a kept cookie', async () => {
    const browser = openBrowser(app);
    const callback = await returnFromGoogle(browser, ADA);
    const kept = String(callback.headers['set-cookie']).match(
      /billerizer\.session_token=[^;]+/,
    )?.[0];
    expect(kept).toBeDefined();
    await anonymous()
      .get('/api/auth/me')
      .set('Cookie', String(kept))
      .expect(200);

    await browser.post('/api/auth/sign-out').expect(204);

    await browser.get('/api/auth/me').expect(401);
    await anonymous()
      .get('/api/auth/me')
      .set('Cookie', String(kept))
      .expect(401);
  });

  it('rejects an expired session', async () => {
    const browser = await signIn(app);
    const { body } = await browser.get('/api/auth/me').expect(200);
    await db
      .update(sessions)
      .set({ expiresAt: new Date(0) })
      .where(eq(sessions.userId, body.id));

    await browser.get('/api/auth/me').expect(401);
  });

  it('refuses changes from another origin', async () => {
    const browser = await signIn(app);
    const category = { name: 'Origin', color: 'green' };

    await browser
      .post('/api/categories')
      .set('Origin', 'https://evil.example')
      .send(category)
      .expect(403);
    await browser
      .post('/api/categories')
      .unset('Origin')
      .send(category)
      .expect(403);
    await browser
      .post('/api/auth/sign-out')
      .set('Origin', 'http://localhost:4000')
      .expect(403);
    await anonymous().post('/api/auth/sign-in').expect(403);

    await browser.get('/api/auth/me').expect(200);
  });
});
