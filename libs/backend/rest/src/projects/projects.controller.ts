import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { JwtGuard, MemberId } from '@workspace/backend-auth';
import { ProjectsService } from '@workspace/backend-domain';
import type { ProjectSummary } from '@workspace/shared-types';
import { ProjectResponse } from './dto/project-response.dto.js';

@ApiTags('Projets')
@ApiBearerAuth()
@UseGuards(JwtGuard)
@Controller('api/projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  @ApiOkResponse({ type: [ProjectResponse] })
  async list(@MemberId() memberId: number): Promise<ProjectSummary[]> {
    return (await this.projects.list(memberId)).map(({ id, name }) => ({ id, name }));
  }
}
