import { BadRequestException } from '@nestjs/common';
import type { ProjectsService } from '@workspace/backend-domain';
import DataLoader from 'dataloader';
import type { MemberNode } from './models/member.model';

export function createMembersLoader(projects: ProjectsService): DataLoader<number, MemberNode> {
  return new DataLoader<number, MemberNode>(async (ids) => {
    const rows = await projects.members(ids);
    const byId = new Map(rows.map((member) => [member.id, member]));

    return ids.map((id) => byId.get(id) ?? new BadRequestException('Membre introuvable.'));
  });
}
