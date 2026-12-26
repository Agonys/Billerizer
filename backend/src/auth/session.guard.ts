import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { fromNodeHeaders } from 'better-auth/node';
import type { Request, Response } from 'express';
import { isAllowed } from './allowed-emails.js';
import { readAuthSettings } from './auth.settings.js';
import { AUTH } from './auth.js';
import type { Auth } from './auth.js';
import { IS_PUBLIC } from './public.decorator.js';
import { setCookies } from './set-cookies.js';

export type SignedInRequest = Request & {
  user: Auth['$Infer']['Session']['user'];
};

/**
 * Every endpoint needs a session of an allowed email unless it is marked
 * @Public().
 */
@Injectable()
export class SessionGuard implements CanActivate {
  private readonly allowedEmails: ReadonlySet<string>;

  constructor(
    @Inject(AUTH) private readonly auth: Auth,
    private readonly reflector: Reflector,
    config: ConfigService,
  ) {
    this.allowedEmails = readAuthSettings(config).allowedEmails;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const http = context.switchToHttp();
    const request = http.getRequest<SignedInRequest>();
    const { headers, response: session } = await this.auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
      returnHeaders: true,
    });
    // An active session gets a later expiry from time to time.
    setCookies(headers, http.getResponse<Response>());
    if (!session) throw new UnauthorizedException('Sign in first');
    // The list may have changed since this session began.
    if (!isAllowed(session.user, this.allowedEmails)) {
      throw new ForbiddenException('This email may not use the app');
    }

    request.user = session.user;
    return true;
  }
}
