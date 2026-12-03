import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import {
  CanActivate, ConflictException, ExecutionContext, Injectable, Module, UnauthorizedException,
  createParamDecorator,
} from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { JwtModule, JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { DatabaseModule, PrismaService } from '@workspace/backend-database';
import type { Credentials, Session } from '@workspace/shared-types';
import { normalizeEmail } from '@workspace/shared-utils';

const derive = promisify(scrypt);

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const key = await derive(password, salt, 64) as Buffer;
  return salt + ':' + key.toString('hex');
}

export async function verifyPassword(password: string, hash: string) {
  const [salt, encoded] = hash.split(':');
  const key = await derive(password, salt, 64) as Buffer;
  return timingSafeEqual(key, Buffer.from(encoded, 'hex'));
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {}

  async register({ email, password }: Credentials): Promise<Session> {
    const passwordHash = await hashPassword(password);
    try {
      const member = await this.prisma.db.orm.public.Member.create({
        email: normalizeEmail(email), passwordHash,
      });
      return this.session(member.id);
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('Ce compte existe déjà.');
      throw error;
    }
  }

  async login({ email, password }: Credentials): Promise<Session> {
    const member = await this.prisma.db.orm.public.Member
      .where({ email: normalizeEmail(email) }).first();
    const hash = member?.passwordHash ?? '00000000000000000000000000000000:' + '00'.repeat(64);
    if (!(await verifyPassword(password, hash)) || !member) {
      throw new UnauthorizedException('Identifiants invalides.');
    }
    return this.session(member.id);
  }

  private async session(id: number): Promise<Session> {
    return { accessToken: await this.jwt.signAsync({ sub: id }) };
  }
}

function isUniqueViolation(error: unknown): boolean {
  const seen = new Set<object>();
  while (error && typeof error === 'object' && !seen.has(error)) {
    if ('code' in error && error.code === '23505') return true;
    seen.add(error);
    error = 'cause' in error ? error.cause : undefined;
  }
  return false;
}

type AuthRequest = Request & { memberId?: number };

function request(context: ExecutionContext): AuthRequest {
  if (context.getType<string>() === 'graphql') {
    return GqlExecutionContext.create(context).getContext<{ req: AuthRequest }>().req;
  }
  return context.switchToHttp().getRequest<AuthRequest>();
}

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext) {
    const req = request(context);
    const token = /^Bearer (\S+)$/i.exec(req.headers.authorization ?? '')?.[1];
    if (!token) throw new UnauthorizedException();
    try {
      const { sub } = await this.jwt.verifyAsync<{ sub: number }>(token);
      if (!Number.isSafeInteger(sub) || sub < 1) throw new UnauthorizedException();
      req.memberId = sub;
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}

export const MemberId = createParamDecorator((_: unknown, context: ExecutionContext) =>
  request(context).memberId,
);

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
