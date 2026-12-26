import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { fromNodeHeaders } from 'better-auth/node';
import type { Request, Response } from 'express';
import { AUTH } from './auth.js';
import type { Auth } from './auth.js';
import { IS_PUBLIC } from './public.decorator.js';
import { setCookies } from './set-cookies.js';

export type SignedInRequest = Request & {
  user: Auth['$Infer']['Session']['user'];
};

/** Every endpoint needs a session unless it is marked @Public(). */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    @Inject(AUTH) private readonly auth: Auth,
    private readonly reflector: Reflector,
  ) {}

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

    request.user = session.user;
    return true;
  }
}
