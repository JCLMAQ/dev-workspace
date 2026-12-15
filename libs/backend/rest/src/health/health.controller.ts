import { Public } from '@workspace/backend-auth';
import { Controller, Get } from '@nestjs/common';

@Public(true)
@Controller('api/health')
export class HealthController {
  @Get()
  health() {
    return { status: 'ok' };
  }
}
