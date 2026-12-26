import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ApiExcludeEndpoint } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { CurrentUserId } from '../common/current-user.decorator.js';
import { MeResponse, SignInResponse, UpdateMeDto } from './auth.dto.js';
import { AuthService } from './auth.service.js';
import { Public } from './public.decorator.js';
import type { SignedInRequest } from './session.guard.js';
import { setCookies } from './set-cookies.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('sign-in')
  @HttpCode(200)
  async signIn(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SignInResponse> {
    const { headers, url } = await this.auth.startSignIn(request.headers);
    setCookies(headers, response);
    return { url };
  }

  // Google sends the browser here, so it is not part of the API client.
  @Public()
  @Get('callback/google')
  @ApiExcludeEndpoint()
  async finishSignIn(@Req() request: Request, @Res() response: Response) {
    const { headers, location } = await this.auth.finishSignIn(
      request.originalUrl,
      request.headers,
    );
    setCookies(headers, response);
    response.redirect(location);
  }

  @Post('sign-out')
  @HttpCode(204)
  async signOut(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    setCookies(await this.auth.signOut(request.headers), response);
  }

  @Get('me')
  me(@Req() { user }: SignedInRequest): MeResponse {
    return {
      id: user.id,
      email: user.email,
      displayName: user.name,
      avatarUrl: user.image ?? null,
    };
  }

  @Patch('me')
  updateMe(
    @CurrentUserId() userId: string,
    @Body() dto: UpdateMeDto,
  ): Promise<MeResponse> {
    return this.auth.updateProfile(userId, dto);
  }
}
