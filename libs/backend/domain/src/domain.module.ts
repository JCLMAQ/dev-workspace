import { Module } from '@nestjs/common';
import { DatabaseModule } from '@workspace/backend-database';
import { ProjectsService } from './projects.service';
import { UsersService } from './users.service';

@Module({
  imports: [DatabaseModule],
  providers: [ProjectsService, UsersService],
  exports: [ProjectsService, UsersService],
})
export class DomainModule {}
