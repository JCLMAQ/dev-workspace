import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@workspace/backend-database';
import { normalizeEmail } from '@workspace/shared-utils';

interface CreateUser {
  name: string;
  email: string;
}

type UpdateUser = Partial<CreateUser>;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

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
      const user = await this.users.where({ id, deletedAt: null }).update({
        ...(name !== undefined && { name: name.trim() }),
        ...(email !== undefined && { email: normalizeEmail(email) }),
      });
      if (!user) throw new NotFoundException('Utilisateur introuvable.');
      return user;
    } catch (error) {
      this.handleWriteError(error);
    }
  }

  async remove(id: string): Promise<void> {
    const user = await this.users.where({ id, deletedAt: null }).update({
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
