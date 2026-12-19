import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@workspace/backend-database';
import type { ThemeColor } from '@workspace/shared-types';
import { normalizeEmail } from '@workspace/shared-utils';

interface CreateUser {
  name: string;
  email: string;
}

type UpdateUser = Partial<CreateUser>;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async setThemeColor(id: string, authVersion: number, color: ThemeColor): Promise<void> {
    const db = this.prisma.db;
    const { affectedRows } = await db.execute(db.raw.sql`
      UPDATE "public"."User"
      SET "preference" = jsonb_set(
        CASE WHEN jsonb_typeof("preference"::jsonb) = 'object'
          THEN "preference"::jsonb ELSE '{}'::jsonb END,
        '{themeColor}', to_jsonb(${color}::text)
      ), "updatedAt" = CURRENT_TIMESTAMP
      WHERE "id" = ${id} AND "authVersion" = ${authVersion}
        AND "isDeletedDT" IS NULL AND "isSuspended" IS NULL
    `.affectedCount().build());
    if (affectedRows !== 1) throw new NotFoundException('Utilisateur introuvable.');
  }

  private get users() {
    return this.prisma.db.orm.public.User.select('id', 'name', 'email');
  }

  list(offset: number) {
    return this.users
      .where({ deletedAt: null })
      .orderBy((user) => user.id.asc())
      .offset(offset)
      .limit(100)
      .all();
  }

  async findOne(id: string) {
    const user = await this.users.where({ id, deletedAt: null }).first();
    if (!user) throw new NotFoundException('Utilisateur introuvable.');
    return user;
  }

  async create({ name, email }: CreateUser) {
    try {
      return await this.users.create({ name: name.trim(), email: normalizeEmail(email) });
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  async update(id: string, { name, email }: UpdateUser) {
    if (name === undefined && email === undefined) {
      throw new BadRequestException('Indiquez au moins un champ à modifier.');
    }

    try {
      const normalizedEmail = email === undefined ? undefined : normalizeEmail(email);
      return await this.prisma.db.transaction(async ({ orm: { public: models } }) => {
        const activeUser = models.User.where({ id, deletedAt: null });
        const current = await activeUser.select('id', 'name', 'email', 'authVersion').first();
        if (!current) throw new NotFoundException('Utilisateur introuvable.');
        const emailChanged = normalizedEmail !== undefined && normalizedEmail !== current.email;
        if (!emailChanged && name === undefined) {
          return { id: current.id, name: current.name, email: current.email };
        }
        const user = await activeUser.select('id', 'name', 'email')
          .where({ email: current.email, authVersion: current.authVersion }).updateFirst({
            ...(name !== undefined && { name: name.trim() }),
            ...(emailChanged && {
              email: normalizedEmail, isValidated: null, authVersion: current.authVersion + 1,
            }),
          });
        if (!user) throw new ConflictException('Le compte a été modifié. Réessayez.');
        if (emailChanged) {
          await models.Member.where({ userId: id }).updateAndCount({ email: normalizedEmail });
        }
        return user;
      });
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  async remove(id: string): Promise<void> {
    const user = await this.users.where({ id, deletedAt: null }).updateFirst({
      deletedAt: new Date(),
    });
    if (!user) throw new NotFoundException('Utilisateur introuvable.');
  }

  private handleWriteError(error: unknown): never {
    const seen = new Set<object>();
    for (let cause = error; cause && typeof cause === 'object' && !seen.has(cause);) {
      if ('code' in cause && cause.code === '23505') {
        throw new ConflictException('Cette adresse e-mail est déjà utilisée.');
      }
      seen.add(cause);
      cause = 'cause' in cause ? cause.cause : undefined;
    }
    throw error;
  }
}
