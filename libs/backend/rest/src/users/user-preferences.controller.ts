import { Body, Controller, HttpCode, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiNoContentResponse, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { AuthVersion, UserId } from '@workspace/backend-auth';
import { UsersService } from '@workspace/backend-domain';
import { themeColors, type ThemeColor } from '@workspace/shared-types';

class ThemeColorDto {
  @ApiProperty({ enum: themeColors })
  @IsIn(themeColors)
  themeColor!: ThemeColor;
}

@ApiTags('Utilisateurs')
@ApiBearerAuth()
@Controller('api/me')
export class UserPreferencesController {
  constructor(private readonly users: UsersService) {}

  @Put('theme-color')
  @HttpCode(204)
  @ApiNoContentResponse()
  setThemeColor(@UserId() id: string, @AuthVersion() version: number, @Body() body: ThemeColorDto) {
    return this.users.setThemeColor(id, version, body.themeColor);
  }
}
