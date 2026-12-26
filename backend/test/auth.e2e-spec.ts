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
  GRACE,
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
    expect(callback.headers.location).toBe(`${ORIGIN}/`);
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

    expect(callback.headers.location).toBe(
      `${ORIGIN}/sign-in?error=sign_in_failed`,
    );
    await browser.get('/api/auth/me').expect(401);
  });

  it('rejects a callback that this browser did not start', async () => {
    const { body } = await openBrowser(app).post('/api/auth/sign-in');
    const state = new URL(body.url).searchParams.get('state');

    await openBrowser(app)
      .get('/api/auth/callback/google')
      .query({ code: 'code', state })
      .expect(302)
      .expect('Location', `${ORIGIN}/sign-in?error=sign_in_failed`);
  });

  it('returns to the sign-in page when cancelled at Google', async () => {
    const browser = openBrowser(app);
    const { body } = await browser.post('/api/auth/sign-in');
    const state = new URL(body.url).searchParams.get('state');

    await browser
      .get('/api/auth/callback/google')
      .query({ error: 'access_denied', state })
      .expect(302)
      .expect('Location', `${ORIGIN}/sign-in?error=cancelled`);
  });

  it('changes the display name', async () => {
    const browser = await signIn(app);
    const { body: me } = await browser.get('/api/auth/me').expect(200);

    const renamed = await browser
      .patch('/api/auth/me')
      .send({ displayName: '  Countess  ' })
      .expect(200);

    expect(renamed.body).toEqual({ ...me, displayName: 'Countess' });
    await browser.get('/api/auth/me').expect(200, renamed.body);
  });

  it('keeps the chosen name and email on the next sign-in', async () => {
    const browser = await signIn(app);
    const { body: me } = await browser
      .patch('/api/auth/me')
      .send({ displayName: 'Countess' })
      .expect(200);

    const again = await signIn(app, {
      ...ADA,
      name: 'Ada King',
      email: GRACE.email,
    });

    await again.get('/api/auth/me').expect(200, me);
  });

  it('takes the avatar from Google on every sign-in', async () => {
    await signIn(app);
    const picture = 'https://example.com/new.png';

    const again = await signIn(app, { ...ADA, picture });

    const { body } = await again.get('/api/auth/me').expect(200);
    expect(body.avatarUrl).toBe(picture);
  });

  it('restores an avatar that is missing in the database', async () => {
    const browser = await signIn(app);
    await db.update(users).set({ avatarUrl: null });

    await signIn(app);

    const { body } = await browser.get('/api/auth/me').expect(200);
    expect(body.avatarUrl).toBe(ADA.picture);
  });

  it('shortens a Google name that is too long', async () => {
    // The emoji is two UTF-16 units and must not be cut in half.
    const start = `${'a'.repeat(39)}\u{1F600}`;

    await db.delete(users); // Only a first sign-in takes Google's name.

    const browser = await signIn(app, { ...ADA, name: `${start} and more` });

    const { body } = await browser.get('/api/auth/me').expect(200);
    expect(body.displayName).toBe(start);
    await browser
      .patch('/api/auth/me')
      .send({ displayName: start })
      .expect(200);
  });

  it('changes only the profile of the signed-in user', async () => {
    const ada = await signIn(app);
    const grace = await signIn(app, GRACE);
    const { body: before } = await grace.get('/api/auth/me').expect(200);

    await ada
      .patch('/api/auth/me')
      .send({ displayName: 'Countess' })
      .expect(200);

    await grace.get('/api/auth/me').expect(200, before);
  });

  it('rejects an invalid profile change', async () => {
    const browser = await signIn(app);
    const { body: before } = await browser.get('/api/auth/me').expect(200);

    for (const change of [
      {},
      { displayName: '   ' },
      { displayName: null },
      { displayName: 'a'.repeat(41) },
      { displayName: 42 },
      { displayName: 'Countess', avatarUrl: 'https://example.com/a.png' },
      { displayName: 'Countess', avatarUrl: null },
      { displayName: 'Countess', email: 'other@example.com' },
      { displayName: 'Countess', googleId: 'google-other' },
      { displayName: 'Countess', id: GRACE.sub },
    ]) {
      await browser.patch('/api/auth/me').send(change).expect(400);
    }

    await browser.get('/api/auth/me').expect(200, before);
  });

  it('answers 401 without a session', async () => {
    await anonymous().get('/api/auth/me').expect(401);
    await anonymous().get('/api/accounts').expect(401);
    await anonymous().get('/api/categories').expect(401);
    await anonymous().get('/api/transactions').expect(401);
    await anonymous()
      .patch('/api/auth/me')
      .set('Origin', ORIGIN)
      .send({ displayName: 'Nobody' })
      .expect(401);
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
    await browser
      .patch('/api/auth/me')
      .set('Origin', 'https://evil.example')
      .send({ displayName: 'Mallory' })
      .expect(403);

    await browser.get('/api/auth/me').expect(200);
  });
});
