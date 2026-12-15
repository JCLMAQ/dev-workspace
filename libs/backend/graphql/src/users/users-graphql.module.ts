import { Module } from '@nestjs/common';
import { AuthModule } from '@workspace/backend-auth';
import { DomainModule } from '@workspace/backend-domain';
import { UsersResolver } from './users.resolver';

@Module({
  imports: [AuthModule, DomainModule],
  providers: [UsersResolver],
})
export class UsersGraphqlModule {}
