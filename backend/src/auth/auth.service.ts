import {
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { fromNodeHeaders } from 'better-auth/node';
import { eq } from 'drizzle-orm';
import type { IncomingHttpHeaders } from 'node:http';
import type { Database } from '../database/database.js';
import { users } from '../database/schema/user.js';
import { EMAIL_NOT_ALLOWED } from './allowed-emails.js';
import type { MeResponse, UpdateMeDto } from './auth.dto.js';
import { AUTH, AUTH_PATH } from './auth.js';
import type { Auth } from './auth.js';

// Until there is a web app, a finished sign-in shows who you are.
const SIGNED_IN_PATH = `${AUTH_PATH}/me`;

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
    if (error === EMAIL_NOT_ALLOWED) {
      throw new ForbiddenException('This email may not sign in');
    }
    if (!target || error) {
      throw new UnauthorizedException(
        `Sign-in failed: ${error ?? response.status}`,
      );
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
