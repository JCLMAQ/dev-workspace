import 'reflect-metadata';
import { mkdir, writeFile } from 'node:fs/promises';
import { NestFactory } from '@nestjs/core';
import { GraphQLSchemaBuilderModule, GraphQLSchemaFactory } from '@nestjs/graphql';
import { printSchema } from 'graphql';
import { graphqlBuildOptions, graphqlResolvers } from '../../../../libs/backend/graphql/src';

const app = await NestFactory.createApplicationContext(GraphQLSchemaBuilderModule, { logger: false });
try {
  const schema = await app.get(GraphQLSchemaFactory).create(graphqlResolvers, graphqlBuildOptions);
  await mkdir('dist/schema', { recursive: true });
  await writeFile('dist/schema/schema.graphql', printSchema(schema) + '\n');
} finally {
  await app.close();
}
