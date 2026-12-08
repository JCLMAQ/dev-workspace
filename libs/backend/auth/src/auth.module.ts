import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { DatabaseModule } from '@workspace/backend-database';
import { AuthService } from './auth.service';
import { JwtGuard } from './jwt.guard';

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
  providers: [AuthService, JwtGuard],
  exports: [AuthService, JwtGuard, JwtModule],
})
export class AuthModule {}
