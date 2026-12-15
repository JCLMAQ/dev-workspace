import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AllowApiKey, MemberId } from '@workspace/backend-auth';
import { ProjectsService } from '@workspace/backend-domain';
import type { ProjectSummary } from '@workspace/shared-types';
import { ProjectResponse } from './dto/project-response.dto.js';

@ApiTags('Projets')
@ApiBearerAuth()
@Controller('api/projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  @AllowApiKey(true)
  @ApiOkResponse({ type: [ProjectResponse] })
  async list(@MemberId() memberId: number): Promise<ProjectSummary[]> {
    return (await this.projects.list(memberId)).map(({ id, name }) => ({ id, name }));
  }
}
