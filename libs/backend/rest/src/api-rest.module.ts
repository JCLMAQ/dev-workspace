import { Module } from '@nestjs/common';
import { AuthHttpModule } from './auth/auth-http.module.js';
import { HealthModule } from './health/health.module.js';
import { ProjectsHttpModule } from './projects/projects-http.module.js';

@Module({ imports: [AuthHttpModule, ProjectsHttpModule, HealthModule] })
export class ApiRestModule {}
