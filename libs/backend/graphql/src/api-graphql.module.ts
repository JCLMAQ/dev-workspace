import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import type { Request } from 'express';
import { DomainModule, ProjectsService } from '@workspace/backend-domain';
import { CatalogGraphqlModule } from './catalog/catalog-graphql.module';
import { graphqlBuildOptions } from './graphql-schema';
import { createMembersLoader } from './projects/members.loader';
import { ProjectsGraphqlModule } from './projects/projects-graphql.module';
import { UsersGraphqlModule } from './users/users-graphql.module';

@Module({
  imports: [
    ProjectsGraphqlModule,
    CatalogGraphqlModule,
    UsersGraphqlModule,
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
          members: createMembersLoader(projects),
        }),
      }),
    }),
  ],
})
export class ApiGraphqlModule {}
