import { Module } from '@nestjs/common';
import { DatabaseModule } from '@workspace/backend-database';
import { ProjectsService } from './projects.service';

@Module({
  imports: [DatabaseModule],
  providers: [ProjectsService],
  exports: [ProjectsService],
})
export class DomainModule {}
