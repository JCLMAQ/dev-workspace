import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '@workspace/backend-database';
import { normalizeEmail } from '@workspace/shared-utils';
import nodemailer from 'nodemailer';
import { randomToken, tokenDigest } from './token-secret';
import { hashPassword } from './password';

const invalidToken = () => new BadRequestException('Jeton invalide ou expiré.');

@Injectable()
export class AccountTokensService {
  private readonly logger = new Logger(AccountTokensService.name);

  constructor(private readonly prisma: PrismaService) {}

  requestReset(email: string) {
    this.queue('FORGOT', normalizeEmail(email));
  }

  requestValidation(userId: string) {
    this.queue('ACCOUNT', userId);
  }

  async reset(token: string, password: string) {
    const db = this.prisma.db;
    const record = await db.orm.public.Token.where({
      tokenId: tokenDigest(token), type: 'FORGOT', valid: true,
    }).where((row) => row.expiration.gte(new Date())).first();
    if (!record?.targetEmail) throw invalidToken();
    const targetEmail = record.targetEmail;
    const passwordHash = await hashPassword(password);
    await db.transaction(async ({ orm: { public: models } }) => {
      const changed = await models.User.where({
        id: record.userId, email: targetEmail, authVersion: record.authVersion,
        deletedAt: null, isSuspended: null,
      }).updateAndCount({ authVersion: record.authVersion + 1 });
      if (changed !== 1) throw invalidToken();
      const consumed = await models.Token.where({ id: record.id, valid: true })
        .where((row) => row.expiration.gte(new Date())).updateAndCount({ valid: false });
      if (consumed !== 1) throw invalidToken();
      const updated = await models.UserSecret.where({ userId: targetEmail })
        .updateAndCount({ pwdHash: passwordHash });
      if (updated !== 1) throw invalidToken();
    });
  }

  async validate(token: string) {
    const db = this.prisma.db;
    await db.transaction(async ({ orm: { public: models } }) => {
      const record = await models.Token.where({
        tokenId: tokenDigest(token), type: 'ACCOUNT', valid: true,
      }).where((row) => row.expiration.gte(new Date())).first();
      if (!record?.targetEmail) throw invalidToken();
      const changed = await models.User.where({
        id: record.userId, email: record.targetEmail, authVersion: record.authVersion,
        deletedAt: null, isSuspended: null, isValidated: null,
      }).updateAndCount({ isValidated: new Date() });
      if (changed !== 1) throw invalidToken();
      const consumed = await models.Token.where({ id: record.id, valid: true })
        .where((row) => row.expiration.gte(new Date())).updateAndCount({ valid: false });
      if (consumed !== 1) throw invalidToken();
    });
  }

  private queue(type: 'FORGOT' | 'ACCOUNT', value: string) {
    const smtp = process.env.IAM_SMTP_URL;
    const from = process.env.IAM_MAIL_FROM;
    if (!smtp || !from) throw new ServiceUnavailableException('Courriel IAM indisponible.');
    void this.send(type, value, smtp, from).catch(() => this.logger.warn('Une notification IAM a échoué.'));
  }

  private async send(type: 'FORGOT' | 'ACCOUNT', value: string, smtp: string, from: string) {
    const db = this.prisma.db;
    const user = await db.orm.public.User.where({
      ...(type === 'FORGOT' ? { email: value } : { id: value, isValidated: null }),
      deletedAt: null, isSuspended: null,
    }).select('id', 'email', 'authVersion').include('userSecret', (secret) => secret.select('id')).first();
    if (!user || (type === 'FORGOT' && !user.userSecret)) return;
    const token = randomToken();
    const ttl = type === 'FORGOT' ? 30 : 24 * 60;
    const now = new Date();
    const record = await db.orm.public.Token.create({
      tokenId: tokenDigest(token), targetEmail: user.email, authVersion: user.authVersion,
      type, userId: user.id, expiration: new Date(now.getTime() + ttl * 60_000), updatedAt: now,
      isPublic: false,
    });
    const subject = type === 'FORGOT' ? 'Réinitialisation de votre mot de passe' : 'Validation de votre adresse';
    try {
      const endpoint = new URL(smtp);
      if (process.env.NODE_ENV === 'production' && endpoint.protocol === 'smtp:') {
        endpoint.searchParams.set('requireTLS', 'true');
      }
      const transport = nodemailer.createTransport(endpoint.toString(), { disableFileAccess: true, disableUrlAccess: true });
      await transport.sendMail({
        from, to: user.email, subject,
        text: `${subject}\n\nCode à usage unique : ${token}\n\nCe code expire dans ${ttl} minutes.`,
      });
    } catch (error) {
      await db.orm.public.Token.where({ id: record.id }).updateAndCount({ valid: false });
      throw error;
    }
  }
}
