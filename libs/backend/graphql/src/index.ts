import { BadRequestException, Module, UseGuards } from '@nestjs/common';
import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import {
  Args, Context, Field, GraphQLModule, Int, Mutation, ObjectType, Parent, Query,
  ResolveField, Resolver,
} from '@nestjs/graphql';
import DataLoader from 'dataloader';
import type { Request } from 'express';
import { AuthModule, JwtGuard, MemberId } from '@workspace/backend-auth';
import { DatabaseModule } from '@workspace/backend-database';
import { DomainModule, ProjectsService } from '@workspace/backend-domain';
import { CatalogResolver } from './catalog.resolver';
import { domainModelTypes } from './domain-models';

@ObjectType('Member')
class MemberNode {
  @Field(() => Int) id!: number;
  @Field() email!: string;
}

@ObjectType('Project')
class ProjectNode {
  @Field(() => Int) id!: number;
  @Field() name!: string;
  @Field(() => MemberNode) owner!: MemberNode;
}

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

export const graphqlResolvers = [ProjectsResolver, CatalogResolver];
export const graphqlBuildOptions = { orphanedTypes: domainModelTypes };

@Module({
  imports: [
    AuthModule,
    DatabaseModule,
    DomainModule,
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      imports: [DomainModule],
      inject: [ProjectsService],
      useFactory: (projects: ProjectsService) => ({
        autoSchemaFile: true,
        buildSchemaOptions: graphqlBuildOptions,
        path: '/graphql',
        context: ({ req }: { req: Request }) => ({
          req,
          members: new DataLoader<number, MemberNode>(async (ids) => {
            const rows = await projects.members(ids);
            const byId = new Map(rows.map((member) => [member.id, member]));
            return ids.map((id) => byId.get(id) ?? new BadRequestException('Membre introuvable.'));
          }),
        }),
      }),
    }),
  ],
  providers: graphqlResolvers,
})
export class ApiGraphqlModule {}
