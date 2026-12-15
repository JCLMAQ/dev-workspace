import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '@workspace/backend-database';
import { Secret, TOTP } from 'otpauth';
import { verifyPassword } from './password';

@Injectable()
export class TotpService {
  constructor(private readonly prisma: PrismaService) {}

  async start(userId: string, password: string) {
    const user = await this.prisma.db.orm.public.User
      .where({ id: userId, deletedAt: null, isSuspended: null })
      .select('email', 'authVersion', 'isTfaEnable')
      .include('userSecret', (secret) => secret.select('pwdHash')).first();
    const valid = await verifyPassword(password, user?.userSecret?.pwdHash ?? '');
    if (!user || !valid || user.isTfaEnable) throw new UnauthorizedException();

    const secret = new Secret({ size: 20 });
    const expiresAt = Date.now() + 10 * 60_000;
    return {
      uri: this.totp(secret, user.email).toString(),
      enrollment: this.encrypt(JSON.stringify({ userId, version: user.authVersion, expiresAt, secret: secret.base32 }), 'enrollment'),
    };
  }

  async confirm(userId: string, enrollment: string, code: string) {
    let pending: { userId: string; version: number; expiresAt: number; secret: string };
    try {
      pending = JSON.parse(this.decrypt(enrollment, 'enrollment'));
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      throw new UnauthorizedException();
    }
    if (pending.userId !== userId || pending.expiresAt <= Date.now()) throw new UnauthorizedException();
    const step = this.step(pending.secret, code);
    if (step === null) throw new UnauthorizedException();

    const db = this.prisma.db;
    await db.transaction(async ({ orm: { public: models } }) => {
      const updated = await models.User.where({
        id: userId, authVersion: pending.version, isTfaEnable: false, deletedAt: null, isSuspended: null,
      }).updateAndCount({
        isTfaEnable: true, tfaSecret: this.encrypt(pending.secret, userId), lastTotpStep: step,
        authVersion: pending.version + 1,
      });
      if (updated !== 1) throw new UnauthorizedException();
    });
  }

  async verify(user: {
    id: string; authVersion: number; tfaSecret: string | null; lastTotpStep: number | null;
  }, code?: string) {
    if (!code || !user.tfaSecret) return false;
    let secret: string;
    try {
      // Existing imports may contain a base32 secret. New enrollments use authenticated encryption.
      secret = user.tfaSecret.startsWith('v1.') ? this.decrypt(user.tfaSecret, user.id) : user.tfaSecret;
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      return false;
    }
    const step = this.step(secret, code);
    if (step === null || (user.lastTotpStep !== null && step <= user.lastTotpStep)) return false;
    const updated = await this.prisma.db.orm.public.User.where({
      id: user.id, authVersion: user.authVersion, lastTotpStep: user.lastTotpStep,
      isTfaEnable: true, deletedAt: null, isSuspended: null,
    }).updateAndCount({
      lastTotpStep: step,
      ...(user.tfaSecret.startsWith('v1.') ? {} : { tfaSecret: this.encrypt(secret, user.id) }),
    });
    return updated === 1;
  }

  private totp(secret: Secret, email = '') {
    return new TOTP({ issuer: 'dev-workspace', label: email, secret, algorithm: 'SHA1', digits: 6, period: 30 });
  }

  private step(secret: string, code: string) {
    if (!/^\d{6}$/.test(code)) return null;
    const now = Date.now();
    const delta = this.totp(Secret.fromBase32(secret)).validate({ token: code, timestamp: now, window: 1 });
    return delta === null ? null : Math.floor(now / 30_000) + delta;
  }

  private key() {
    const key = process.env.IAM_TOTP_KEY;
    if (!key || !/^[a-f0-9]{64}$/i.test(key)) throw new ServiceUnavailableException('Configuration 2FA indisponible.');
    return Buffer.from(key, 'hex');
  }

  private encrypt(value: string, context: string) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key(), iv);
    cipher.setAAD(Buffer.from(context));
    const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    return ['v1', iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), encrypted.toString('base64url')].join('.');
  }

  private decrypt(value: string, context: string) {
    const [format, iv, tag, encrypted, extra] = value.split('.');
    if (format !== 'v1' || !iv || !tag || !encrypted || extra !== undefined) throw new UnauthorizedException();
    const decipher = createDecipheriv('aes-256-gcm', this.key(), Buffer.from(iv, 'base64url'));
    decipher.setAAD(Buffer.from(context));
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([decipher.update(Buffer.from(encrypted, 'base64url')), decipher.final()]).toString('utf8');
  }
}
