import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '@workspace/backend-database';
import type { Credentials, Session } from '@workspace/shared-types';
import { normalizeEmail } from '@workspace/shared-utils';
import { hashPassword, verifyPassword } from './password';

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
