import { Module } from '@nestjs/common';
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
        if (!secret || secret.length < 32) throw new Error('JWT_SECRET doit contenir au moins 32 caractères.');
        return {
          secret,
          signOptions: { algorithm: 'HS256', expiresIn: '1h', issuer: 'dev-workspace' },
          verifyOptions: { algorithms: ['HS256'], issuer: 'dev-workspace' },
        };
      },
    }),
  ],
  providers: [AuthService, JwtGuard, UsersAdminGuard],
  exports: [AuthService, JwtGuard, UsersAdminGuard, JwtModule],
})
export class AuthModule {}
