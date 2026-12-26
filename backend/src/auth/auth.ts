import { randomUUIDv7 } from 'node:crypto';
import { drizzleAdapter } from '@better-auth/drizzle-adapter/relations-v2';
import { betterAuth } from 'better-auth';
import type { Database } from '../database/database.js';
import { sessions } from '../database/schema/session.js';
import { userIdentities } from '../database/schema/user-identity.js';
import { users } from '../database/schema/user.js';
import { verifications } from '../database/schema/verification.js';
import { EMAIL_NOT_ALLOWED, isAllowed } from './allowed-emails.js';
import { MAX_DISPLAY_NAME_LENGTH } from './auth.dto.js';
import type { AuthSettings } from './auth.settings.js';

export const AUTH = Symbol('AUTH');
export const AUTH_PATH = '/api/auth';

// We only need to know who signed in, never to call Google for the user.
const NO_TOKENS = { accessToken: null, refreshToken: null, idToken: null };

// A longer Google name is cut off rather than refused. Array.from keeps emoji
// whole and counts like the validation of a changed name.
const shortenName = (name: string) =>
  Array.from(name.trim()).slice(0, MAX_DISPLAY_NAME_LENGTH).join('').trim();

/**
 * The Better Auth instance. Its own HTTP routes are not mounted: only what
 * AuthController calls is reachable.
 */
export function createAuth(db: Database, settings: AuthSettings) {
  return betterAuth({
    baseURL: settings.appUrl,
    basePath: AUTH_PATH,
    secret: settings.secret,
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: {
        user: users,
        session: sessions,
        account: userIdentities,
        verification: verifications,
      },
    }),
    socialProviders: {
      google: {
        clientId: settings.googleClientId,
        clientSecret: settings.googleClientSecret,
        mapProfileToUser: (profile) => ({
          googleId: profile.sub,
          name: shortenName(profile.name),
          image: profile.picture ?? null,
        }),
        // Keeps the avatar equal to the Google picture. What must stay as it
        // is gets removed again in databaseHooks.
        overrideUserInfoOnSignIn: true,
      },
    },
    emailAndPassword: { enabled: false },
    user: {
      fields: { name: 'displayName', image: 'avatarUrl' },
      additionalFields: { googleId: { type: 'string', required: true } },
      // Runs before a user is created and on every later sign-in, with what
      // Google says now. A refusal leaves no user or session behind.
      validateUserInfo: ({ user }) =>
        isAllowed(user, settings.allowedEmails)
          ? undefined
          : { error: EMAIL_NOT_ALLOWED },
    },
    account: {
      // One user is one Google account: a second one with the same email is
      // refused instead of being attached to the existing user.
      accountLinking: { disableImplicitLinking: true },
      updateAccountOnSignIn: false,
    },
    databaseHooks: {
      user: {
        update: {
          // A sign-in must not replace the name the user chose, or the email.
          before: async () => ({
            data: { name: undefined, email: undefined },
          }),
        },
      },
      account: {
        create: {
          before: async (account) => ({ data: { ...account, ...NO_TOKENS } }),
        },
      },
    },
    advanced: {
      cookiePrefix: 'billerizer',
      database: { generateId: () => randomUUIDv7() },
    },
    telemetry: { enabled: false },
  });
}

export type Auth = ReturnType<typeof createAuth>;
