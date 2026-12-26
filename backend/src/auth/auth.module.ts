import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { getDrizzleToken } from '@nestjs/drizzle';
import type { Database } from '../database/database.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { readAuthSettings } from './auth.settings.js';
import { AUTH, createAuth } from './auth.js';
import { OriginGuard } from './origin.guard.js';
import { SessionGuard } from './session.guard.js';

@Module({
  controllers: [AuthController],
  providers: [
    {
      provide: AUTH,
      inject: [getDrizzleToken(), ConfigService],
      useFactory: (db: Database, config: ConfigService) =>
        createAuth(db, readAuthSettings(config)),
    },
    AuthService,
    // These guard the whole app, in this order.
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: SessionGuard },
  ],
})
export class AuthModule {}
