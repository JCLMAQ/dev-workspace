import { Module } from '@nestjs/common';
import { AuthModule } from '@workspace/backend-auth';
import { DomainModule } from '@workspace/backend-domain';
import { ProjectsResolver } from './projects.resolver';

@Module({
  imports: [AuthModule, DomainModule],
  providers: [ProjectsResolver],
})
export class ProjectsGraphqlModule {}
