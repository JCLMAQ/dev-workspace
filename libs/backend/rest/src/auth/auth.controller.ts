import { Body, Controller, Delete, Get, Header, HttpCode, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Matches } from 'class-validator';
import { AccountTokensService, ApiKeysService, AuthService, AuthVersion, Public, TotpService, UserId } from '@workspace/backend-auth';
import { CredentialsBody } from './dto/credentials.dto.js';
import { SessionResponse } from './dto/session-response.dto.js';

import {
  AccountTokenBody, EmailBody, LoginBody, ResetPasswordBody, TotpConfirmBody, TotpStartBody,
} from './dto/iam.dto.js';

class RefreshTokenBody {
  @Matches(/^[a-f0-9]{64}$/)
  refreshToken!: string;
}

@ApiTags('Authentification')
@Controller('api/auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly accounts: AccountTokensService,
    private readonly totp: TotpService,
    private readonly keys: ApiKeysService,
  ) {}

  @Public(true)
  @Post('register')
  @Header('Cache-Control', 'no-store')
  @ApiCreatedResponse({ type: SessionResponse })
  register(@Body() body: CredentialsBody) {
    return this.auth.register(body);
  }

  @Public(true)
  @Post('refresh-tokens')
  @Header('Cache-Control', 'no-store')
  @HttpCode(200)
  @ApiOkResponse({ type: SessionResponse })
  refresh(@Body() body: RefreshTokenBody) {
    return this.auth.refresh(body.refreshToken);
  }

  @Public(true)
  @Post('login')
  @Header('Cache-Control', 'no-store')
  @HttpCode(200)
  @ApiOkResponse({ type: SessionResponse })
  login(@Body() body: LoginBody) {
    return this.auth.login(body);
  }

  @Post('2fa/start')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  startTotp(@UserId() id: string, @Body() body: TotpStartBody) {
    return this.totp.start(id, body.password);
  }

  @Post('2fa/confirm')
  @HttpCode(204)
  confirmTotp(@UserId() id: string, @Body() body: TotpConfirmBody) {
    return this.totp.confirm(id, body.enrollment, body.code);
  }

  @Public(true)
  @Post('forgot-password')
  @HttpCode(202)
  forgotPassword(@Body() body: EmailBody) {
    this.accounts.requestReset(body.email);
  }

  @Public(true)
  @Post('reset-password')
  @HttpCode(204)
  resetPassword(@Body() body: ResetPasswordBody) {
    return this.accounts.reset(body.token, body.password);
  }

  @Post('account-validation/request')
  @HttpCode(202)
  requestAccountValidation(@UserId() id: string) {
    this.accounts.requestValidation(id);
  }

  @Public(true)
  @Post('account-validation/confirm')
  @HttpCode(204)
  validateAccount(@Body() body: AccountTokenBody) {
    return this.accounts.validate(body.token);
  }

  @Post('api-keys')
  @Header('Cache-Control', 'no-store')
  createKey(@UserId() id: string, @AuthVersion() version: number) {
    return this.keys.create(id, version);
  }

  @Get('api-keys')
  listKeys(@UserId() id: string, @AuthVersion() version: number) {
    return this.keys.list(id, version);
  }

  @Delete('api-keys/:id')
  @HttpCode(204)
  revokeKey(@UserId() userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.keys.revoke(userId, id);
  }
}
