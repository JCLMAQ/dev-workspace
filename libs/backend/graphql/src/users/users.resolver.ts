import { BadRequestException, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { JwtGuard, UsersAdminGuard } from '@workspace/backend-auth';
import { UsersService } from '@workspace/backend-domain';
import { AdminUserNode, CreateUserInput, UpdateUserInput } from './user.model';

@Resolver(() => AdminUserNode)
@UseGuards(JwtGuard, UsersAdminGuard)
export class UsersResolver {
  constructor(private readonly usersService: UsersService) {}

  @Query(() => [AdminUserNode])
  users(@Args('offset', { type: () => Int, defaultValue: 0 }) offset: number) {
    if (offset < 0) {
      throw new BadRequestException('Le décalage doit être un entier positif ou nul.');
    }
    return this.usersService.list(offset);
  }

  @Query(() => AdminUserNode)
  user(@Args('id', { type: () => String }, ParseUUIDPipe) id: string) {
    return this.usersService.findOne(id);
  }

  @Mutation(() => AdminUserNode)
  createUser(@Args('input') input: CreateUserInput) {
    return this.usersService.create(input);
  }

  @Mutation(() => AdminUserNode)
  updateUser(
    @Args('id', { type: () => String }, ParseUUIDPipe) id: string,
    @Args('input') input: UpdateUserInput,
  ) {
    return this.usersService.update(id, input);
  }

  @Mutation(() => Boolean)
  async deleteUser(@Args('id', { type: () => String }, ParseUUIDPipe) id: string) {
    await this.usersService.remove(id);
    return true;
  }
}
