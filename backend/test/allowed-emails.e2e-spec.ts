import { INestApplication } from '@nestjs/common';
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
import type { GoogleProfile } from './sign-in.js';
import { createTestApp } from './test-app.js';

const EVE: GoogleProfile = {
  ...ADA,
  sub: 'google-eve',
  email: 'eve@example.com',
};

describe('Allowed emails (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;

  beforeEach(async () => {
    ({ app, db } = await createTestApp());
  });

  afterEach(async () => {
    await app.close();
  });

  async function expectRefused(profile: GoogleProfile) {
    const before = await db.select().from(sessions);
    const browser = openBrowser(app);
    const callback = await returnFromGoogle(browser, profile);

    expect(callback.headers.location).toBe(
      `${ORIGIN}/sign-in?error=email_not_allowed`,
    );
    expect(String(callback.headers['set-cookie'])).not.toContain(
      'session_token',
    );
    expect(await db.select().from(sessions)).toEqual(before);
    await browser.get('/api/auth/me').expect(401);
  }

  async function expectNoUser() {
    expect(await db.select().from(users)).toEqual([]);
    expect(await db.select().from(userIdentities)).toEqual([]);
  }

  // The list is read at startup, so a change takes a restart.
  async function restartWithList(list: string) {
    const original = process.env.ALLOWED_EMAILS;
    await app.close();
    process.env.ALLOWED_EMAILS = list;
    try {
      ({ app, db } = await createTestApp({ keepData: true }));
    } finally {
      process.env.ALLOWED_EMAILS = original;
    }
  }

  it('lets a listed email in, whatever its case', async () => {
    const browser = await signIn(app, { ...ADA, email: 'ADA@example.com' });

    await browser.get('/api/auth/me').expect(200);
    expect(await db.select().from(users)).toMatchObject([{ email: ADA.email }]);
  });

  it('refuses an unlisted email without creating anything', async () => {
    await expectRefused(EVE);
    await expectNoUser();
  });

  it('refuses an unverified email without creating anything', async () => {
    await expectRefused({ ...ADA, email_verified: false });
    await expectNoUser();
  });

  it('checks what Google says when a user returns', async () => {
    await signIn(app);

    await expectRefused({ ...ADA, email_verified: false });
    await expectRefused({ ...ADA, email: EVE.email });
  });

  it('ends the access of an email that left the list', async () => {
    const response = await returnFromGoogle(openBrowser(app), ADA);
    const cookie = String(response.headers['set-cookie']).match(
      /billerizer\.session_token=[^;]+/,
    )?.[0];
    expect(cookie).toBeDefined();

    await restartWithList('grace@example.com');

    for (const path of ['/api/auth/me', '/api/accounts']) {
      await openBrowser(app)
        .get(path)
        .set('Cookie', String(cookie))
        .expect(403);
    }
    await expectRefused(ADA);
  });
});
