import { AccountTokensService } from './account-tokens.service';
import { ApiKeysService } from './api-keys.service';
import { TotpService } from './totp.service';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { DatabaseModule } from '@workspace/backend-database';
import { AuthService } from './auth.service';
import { JwtGuard } from './jwt.guard';
import { UsersAdminGuard } from './users-admin.guard';

@Module({
  imports: [
    DatabaseModule,
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET;
        if (!secret || Buffer.byteLength(secret) < 32) throw new Error('JWT_SECRET doit contenir au moins 32 octets.');
        return {
          secret,
          signOptions: { algorithm: 'HS256', expiresIn: '15m', issuer: 'dev-workspace', audience: 'dev-workspace-api' },
          verifyOptions: { algorithms: ['HS256'], issuer: 'dev-workspace', audience: 'dev-workspace-api' },
        };
      },
    }),
  ],
  providers: [AuthService, AccountTokensService, ApiKeysService, TotpService, JwtGuard, UsersAdminGuard, { provide: APP_GUARD, useExisting: JwtGuard }],
  exports: [AuthService, AccountTokensService, ApiKeysService, TotpService, JwtGuard, UsersAdminGuard, JwtModule],
})
export class AuthModule {}
