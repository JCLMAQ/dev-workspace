import { UseGuards } from '@nestjs/common';
import { Args, Context, Mutation, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import type DataLoader from 'dataloader';
import { JwtGuard, MemberId } from '@workspace/backend-auth';
import { ProjectsService } from '@workspace/backend-domain';
import { MemberNode } from './models/member.model';
import { ProjectNode } from './models/project.model';

@Resolver(() => ProjectNode)
@UseGuards(JwtGuard)
export class ProjectsResolver {
  constructor(private readonly projectsService: ProjectsService) {}

  @Query(() => [ProjectNode])
  projects(@MemberId() memberId: number) {
    return this.projectsService.list(memberId);
  }

  @Mutation(() => ProjectNode)
  createProject(@MemberId() memberId: number, @Args('name') name: string) {
    return this.projectsService.create(memberId, name);
  }

  @ResolveField(() => MemberNode)
  owner(
    @Parent() project: { ownerId: number },
    @Context('members') members: DataLoader<number, MemberNode>,
  ) {
    return members.load(project.ownerId);
  }
}
