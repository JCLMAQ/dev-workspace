import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AuthService } from '@workspace/backend-auth';
import { CredentialsBody } from './dto/credentials.dto.js';
import { SessionResponse } from './dto/session-response.dto.js';

@ApiTags('Authentification')
@Controller('api/auth')
export class AuthController {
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
