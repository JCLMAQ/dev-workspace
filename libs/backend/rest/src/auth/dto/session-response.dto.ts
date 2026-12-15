import { ApiProperty } from '@nestjs/swagger';
import type { Session } from '@workspace/shared-types';

export class SessionResponse implements Session {
  @ApiProperty()
  accessToken!: string;

  @ApiProperty()
  refreshToken!: string;
}
