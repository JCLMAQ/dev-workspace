import { Module } from '@nestjs/common';
import { AuthModule } from '@workspace/backend-auth';
import { DomainModule } from '@workspace/backend-domain';
import { UsersController } from './users.controller.js';
import { UserPreferencesController } from './user-preferences.controller.js';

@Module({
  imports: [AuthModule, DomainModule],
  controllers: [UsersController, UserPreferencesController],
})
export class UsersHttpModule {}
