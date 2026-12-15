import { Module } from '@nestjs/common';
import { AuthHttpModule } from './auth/auth-http.module.js';
import { HealthModule } from './health/health.module.js';
import { ProjectsHttpModule } from './projects/projects-http.module.js';
import { UsersHttpModule } from './users/users-http.module.js';

@Module({ imports: [AuthHttpModule, ProjectsHttpModule, HealthModule, UsersHttpModule] })
export class ApiRestModule {}
