import { Module } from '@nestjs/common';
import { AuthModule } from '@workspace/backend-auth';
import { DomainModule } from '@workspace/backend-domain';
import { ProjectsController } from './projects.controller.js';

@Module({
  imports: [AuthModule, DomainModule],
  controllers: [ProjectsController],
})
export class ProjectsHttpModule {}
