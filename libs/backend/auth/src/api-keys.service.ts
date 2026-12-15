import { randomUUID } from 'node:crypto';
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@workspace/backend-database';
import { randomToken, tokenDigest } from './token-secret';

const keyTtlMs = 90 * 24 * 60 * 60 * 1000;

@Injectable()
export class ApiKeysService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, version: number) {
    const models = this.prisma.db.orm.public;
    const user = await models.User.where({ id: userId, authVersion: version, deletedAt: null, isSuspended: null })
      .select('authVersion', 'isValidated').first();
    if (!user?.isValidated) throw new ForbiddenException('Adresse non validée.');
    const uuid = randomUUID();
    const key = `dw_${uuid}_${randomToken()}`;
    const expiresAt = new Date(Date.now() + keyTtlMs);
    await models.ApiKey.create({
      userId, uuid, key: tokenDigest(key), expiresAt, authVersion: user.authVersion, isPublic: false, updatedAt: new Date(),
    });
    return { id: uuid, key, expiresAt };
  }

  list(userId: string, authVersion: number) {
    return this.prisma.db.orm.public.ApiKey.where({ userId, authVersion, deletedAt: null })
      .where((row) => row.expiresAt.gte(new Date()))
      .select('uuid', 'createdAt', 'expiresAt').all();
  }

  async revoke(userId: string, uuid: string) {
    const count = await this.prisma.db.orm.public.ApiKey.where({ userId, uuid, deletedAt: null })
      .updateAndCount({ deletedAt: new Date() });
    if (count === 0) throw new NotFoundException();
  }

  async authenticate(key: string) {
    const uuid = /^dw_([a-f0-9-]{36})_[a-f0-9]{64}$/.exec(key)?.[1];
    if (!uuid) return null;
    const models = this.prisma.db.orm.public;
    const record = await models.ApiKey.where({ uuid, key: tokenDigest(key), deletedAt: null })
      .where((row) => row.expiresAt.gte(new Date()))
      .select('userId', 'authVersion').first();
    if (!record) return null;
    const user = await models.User.where({
      id: record.userId, authVersion: record.authVersion, deletedAt: null, isSuspended: null,
    }).select('id', 'isValidated')
      .include('projectMember', (member) => member.select('id')).first();
    return user?.isValidated && user.projectMember ? { userId: user.id, memberId: user.projectMember.id } : null;
  }
}
