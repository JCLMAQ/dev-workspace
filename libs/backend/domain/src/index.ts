import { BadRequestException, Injectable, Module } from '@nestjs/common';
import { DatabaseModule, PrismaService } from '@workspace/backend-database';

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  list(ownerId: number) {
    return this.prisma.db.orm.public.Project
      .select('id', 'name', 'ownerId')
      .where({ ownerId })
      .orderBy((project) => project.id.asc())
      .limit(100)
      .all();
  }

  async create(ownerId: number, rawName: string) {
    const name = rawName.trim();
    if (!name || name.length > 100) {
      throw new BadRequestException('Le nom doit contenir entre 1 et 100 caractères.');
    }
    const project = await this.prisma.db.orm.public.Project.create({ name, ownerId });
    return { id: project.id, name: project.name, ownerId: project.ownerId };
  }

  members(ids: readonly number[]) {
    return this.prisma.db.orm.public.Member
      .select('id', 'email')
      .where((member) => member.id.in([...ids]))
      .all();
  }
}

@Module({ imports: [DatabaseModule], providers: [ProjectsService], exports: [ProjectsService] })
export class DomainModule {}
