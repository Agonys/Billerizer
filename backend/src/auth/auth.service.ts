import {
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { fromNodeHeaders } from 'better-auth/node';
import { eq } from 'drizzle-orm';
import type { IncomingHttpHeaders } from 'node:http';
import type { Database } from '../database/database.js';
import { users } from '../database/schema/user.js';
import { EMAIL_NOT_ALLOWED } from './allowed-emails.js';
import type { MeResponse, UpdateMeDto } from './auth.dto.js';
import { AUTH } from './auth.js';
import type { Auth } from './auth.js';

// Pages of the web app: where a finished or failed sign-in sends the browser.
const SIGNED_IN_PATH = '/';
const SIGN_IN_PATH = '/sign-in';

// The app turns these into messages. Nothing more is said about a failure.
function signInErrorCode(error: string | null | undefined) {
  if (error === EMAIL_NOT_ALLOWED) return EMAIL_NOT_ALLOWED;
  if (error === 'access_denied') return 'cancelled';
  return 'sign_in_failed';
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(AUTH) private readonly auth: Auth,
    @InjectDrizzle() private readonly db: Database,
  ) {}

  async updateProfile(userId: string, dto: UpdateMeDto): Promise<MeResponse> {
    const [user] = await this.db
      .update(users)
      .set({ displayName: dto.displayName, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        avatarUrl: users.avatarUrl,
      });
    return user;
  }

  async startSignIn(requestHeaders: IncomingHttpHeaders) {
    const { headers, response } = await this.auth.api.signInSocial({
      body: {
        provider: 'google',
        callbackURL: SIGNED_IN_PATH,
        disableRedirect: true,
      },
      headers: fromNodeHeaders(requestHeaders),
      returnHeaders: true,
    });
    if (!response.url) {
      throw new InternalServerErrorException('No sign-in address');
    }
    return { headers, url: response.url };
  }

  /** Handles Google's answer. `path` is the request path with its query. */
  async finishSignIn(path: string, requestHeaders: IncomingHttpHeaders) {
    const { baseURL } = await this.auth.$context;
    const response = await this.auth.handler(
      new Request(new URL(path, baseURL), {
        headers: fromNodeHeaders(requestHeaders),
      }),
    );

    // The library reports a failure as a redirect to its own error page.
    const location = response.headers.get('location');
    const target = location ? new URL(location, baseURL) : undefined;
    const error = target?.searchParams.get('error');
    if (!target || error) {
      const failure = new URL(SIGN_IN_PATH, baseURL);
      failure.searchParams.set('error', signInErrorCode(error));
      return { headers: new Headers(), location: failure.href };
    }
    return { headers: response.headers, location: target.href };
  }

  async signOut(requestHeaders: IncomingHttpHeaders) {
    const { headers } = await this.auth.api.signOut({
      headers: fromNodeHeaders(requestHeaders),
      returnHeaders: true,
    });
    return headers;
  }
}
