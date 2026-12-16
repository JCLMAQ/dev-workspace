import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { themeColors, type Session, type ThemeColor } from '@workspace/shared-types';

export class SessionResponse implements Session {
  @ApiProperty()
  accessToken!: string;

  @ApiProperty()
  refreshToken!: string;

  @ApiPropertyOptional({ enum: themeColors })
  themeColor?: ThemeColor;
}
