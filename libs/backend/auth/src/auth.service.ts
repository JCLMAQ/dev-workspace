import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '@workspace/backend-database';
import { themeColors, type Credentials, type Session } from '@workspace/shared-types';
import { normalizeEmail } from '@workspace/shared-utils';
import { hashPassword, verifyPassword } from './password';

import { randomToken, tokenDigest } from './token-secret';
import { TotpService } from './totp.service';

const refreshTtlMs = 7 * 24 * 60 * 60 * 1000;

const invalidCredentials = () => new UnauthorizedException('Identifiants invalides.');

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly totp: TotpService,
  ) {}

  async register({ email, password }: Credentials): Promise<Session> {
    email = normalizeEmail(email);
    const passwordHash = await hashPassword(password);
    try {
      const user = await this.prisma.db.transaction(async ({ orm: { public: models } }) => {
        const user = await models.User.create({ email, name: email });
        await models.Member.create({ email, userId: user.id });
        await models.UserSecret.create({ userId: email, pwdHash: passwordHash, updatedAt: new Date() });
        return user;
      });
      return this.session(user.id, user.authVersion);
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('Ce compte existe déjà.');
      throw error;
    }
  }

  async login({ email, password, code }: Credentials & { code?: string }): Promise<Session> {
    email = normalizeEmail(email);
    const models = this.prisma.db.orm.public;
    const user = await models.User.where({ email })
      .select('id', 'deletedAt', 'isSuspended', 'isTfaEnable', 'authVersion', 'tfaSecret', 'lastTotpStep', 'preference')
      .include('userSecret', (secret) => secret.select('pwdHash'))
      .include('projectMember', (member) => member.select('id'))
      .first();

    if (user) {
      const valid = await verifyPassword(password, user.userSecret?.pwdHash ?? '');
      if (!valid || user.deletedAt || user.isSuspended) {
        throw invalidCredentials();
      }
      if (user.isTfaEnable && !(await this.totp.verify(user, code))) throw invalidCredentials();
      if (!user.projectMember) {
        // An existing Member with this email must be reconciled explicitly.
        try {
          await models.Member.create({ email, userId: user.id });
        } catch (error) {
          if (isUniqueViolation(error)) throw invalidCredentials();
          throw error;
        }
      }
      const session = await this.session(user.id, user.authVersion);
      const preference = user.preference;
      const themeColor = themeColors.find(
        (color) => preference && typeof preference === 'object' &&
          'themeColor' in preference && preference.themeColor === color,
      );
      return themeColor ? { ...session, themeColor } : session;
    }

    const legacy = await models.Member.where({ email, userId: null })
      .select('id', 'passwordHash').first();
    const valid = await verifyPassword(password, legacy?.passwordHash ?? '');
    if (!legacy?.passwordHash || !valid) throw invalidCredentials();
    const { id, passwordHash } = legacy;

    try {
      const user = await this.prisma.db.transaction(async ({ orm: { public: models } }) => {
        const user = await models.User.create({ email, name: email });
        const linked = await models.Member.where({ id, userId: null, passwordHash })
          .updateAndCount({ userId: user.id, passwordHash: null });
        if (linked !== 1) throw invalidCredentials();
        await models.UserSecret.create({ userId: email, pwdHash: passwordHash, updatedAt: new Date() });
        return user;
      });
      return this.session(user.id, user.authVersion);
    } catch (error) {
      if (isUniqueViolation(error)) throw invalidCredentials();
      throw error;
    }
  }

  async refresh(refreshToken: string): Promise<Session> {
    const db = this.prisma.db;
    const tokenId = tokenDigest(refreshToken);
    const validSince = new Date(Date.now() - refreshTtlMs);
    const stored = await db.orm.public.RefreshToken
      .where({ tokenId, deletedAt: null })
      .where((row) => row.updatedAt.gte(validSince))
      .select('userId', 'authVersion').first();
    if (!stored) throw invalidCredentials();

    const user = await db.orm.public.User
      .where({ id: stored.userId, authVersion: stored.authVersion, deletedAt: null, isSuspended: null })
      .select('id', 'authVersion').first();
    if (!user) throw invalidCredentials();

    const session = await this.issueTokens(user.id, user.authVersion);
    const updated = await db.orm.public.RefreshToken
      .where({ userId: user.id, authVersion: user.authVersion, tokenId, deletedAt: null })
      .where((row) => row.updatedAt.gte(validSince))
      .updateAndCount({ tokenId: tokenDigest(session.refreshToken) });
    if (updated !== 1) throw invalidCredentials();
    return session;
  }

  private async session(id: string, version: number): Promise<Session> {
    const session = await this.issueTokens(id, version);
    const db = this.prisma.db;
    const written = await db.execute(db.raw.sql`
      INSERT INTO "public"."RefreshToken" ("userId", "tokenId", "authVersion", "createdAt", "updatedAt")
      SELECT "id", ${tokenDigest(session.refreshToken)}, "authVersion", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      FROM "public"."User"
      WHERE "id" = ${id} AND "authVersion" = ${version} AND "isDeletedDT" IS NULL AND "isSuspended" IS NULL
      ON CONFLICT ("userId") DO UPDATE
      SET "tokenId" = EXCLUDED."tokenId", "authVersion" = EXCLUDED."authVersion", "updatedAt" = EXCLUDED."updatedAt", "isDeletedDT" = NULL
      WHERE "RefreshToken"."authVersion" <= EXCLUDED."authVersion"
    `.affectedCount().build());
    if (written.affectedRows !== 1) throw invalidCredentials();
    return session;
  }

  private async issueTokens(id: string, version: number) {
    return {
      accessToken: await this.jwt.signAsync({ sub: id, tokenUse: 'access', version }),
      refreshToken: randomToken(),
    };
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
