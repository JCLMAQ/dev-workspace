import {
  Body, Controller, DefaultValuePipe, Delete, Get, HttpCode, Param,
  ParseIntPipe, ParseUUIDPipe, Patch, Post, Query, UseGuards,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiBearerAuth, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiTags,
} from '@nestjs/swagger';
import { JwtGuard, UsersAdminGuard } from '@workspace/backend-auth';
import { UsersService } from '@workspace/backend-domain';
import { CreateUserDto, UpdateUserDto, UserResponseDto } from './user.dto.js';

@ApiTags('Utilisateurs')
@ApiBearerAuth()
@UseGuards(JwtGuard, UsersAdminGuard)
@Controller('api/users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @ApiOkResponse({ type: [UserResponseDto] })
  list(@Query('offset', new DefaultValuePipe(0), ParseIntPipe) offset: number) {
    if (!Number.isSafeInteger(offset) || offset < 0) {
      throw new BadRequestException('Le décalage doit être un entier positif ou nul.');
    }
    return this.users.list(offset);
  }

  @Get(':id')
  @ApiOkResponse({ type: UserResponseDto })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.findOne(id);
  }

  @Post()
  @ApiCreatedResponse({ type: UserResponseDto })
  create(@Body() body: CreateUserDto) {
    return this.users.create(body);
  }

  @Patch(':id')
  @ApiOkResponse({ type: UserResponseDto })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() body: UpdateUserDto) {
    return this.users.update(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse()
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.remove(id);
  }
}
