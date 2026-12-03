import {
  Body, Controller, Get, HttpCode, Module, Post, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsEmail, IsString, Length, MaxLength } from 'class-validator';
import { AuthModule, AuthService, JwtGuard, MemberId } from '@workspace/backend-auth';
import { DomainModule, ProjectsService } from '@workspace/backend-domain';
import type { Credentials, ProjectSummary, Session } from '@workspace/shared-types';

class CredentialsBody implements Credentials {
  @ApiProperty({ format: 'email', maxLength: 254 })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ minLength: 12, maxLength: 128, writeOnly: true })
  @IsString()
  @Length(12, 128)
  password!: string;
}

class SessionResponse implements Session {
  @ApiProperty()
  accessToken!: string;
}

class ProjectResponse implements ProjectSummary {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;
}

@ApiTags('Authentification')
@Controller('api/auth')
class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @ApiCreatedResponse({ type: SessionResponse })
  register(@Body() body: CredentialsBody) {
    return this.auth.register(body);
  }

  @Post('login')
  @HttpCode(200)
  @ApiOkResponse({ type: SessionResponse })
  login(@Body() body: CredentialsBody) {
    return this.auth.login(body);
  }
}

@ApiTags('Projets')
@ApiBearerAuth()
@UseGuards(JwtGuard)
@Controller('api/projects')
class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  @ApiOkResponse({ type: [ProjectResponse] })
  async list(@MemberId() id: number): Promise<ProjectSummary[]> {
    return (await this.projects.list(id)).map(({ id, name }) => ({ id, name }));
  }
}

@Controller('api/health')
class HealthController {
  @Get()
  health() {
    return { status: 'ok' };
  }
}

@Module({ imports: [AuthModule, DomainModule], controllers: [AuthController, ProjectsController, HealthController] })
export class ApiRestModule {}
