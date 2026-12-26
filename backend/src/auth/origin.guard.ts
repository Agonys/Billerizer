import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { readAuthSettings } from './auth.settings.js';

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

/**
 * Stops other websites from changing data with the user's cookie: browsers
 * send the Origin header with every request that can change something.
 */
@Injectable()
export class OriginGuard implements CanActivate {
  private readonly appUrl: string;

  constructor(config: ConfigService) {
    this.appUrl = readAuthSettings(config).appUrl;
  }

  canActivate(context: ExecutionContext): boolean {
    const { method, headers } = context.switchToHttp().getRequest<Request>();
    if (SAFE_METHODS.includes(method) || headers.origin === this.appUrl) {
      return true;
    }
    throw new ForbiddenException('Request from a foreign origin');
  }
}
