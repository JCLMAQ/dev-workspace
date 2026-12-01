import type { CodegenConfig } from '@graphql-codegen/cli';

export default {
  schema: 'dist/schema/schema.graphql',
  documents: 'libs/frontend/data-access/src/graphql/*.graphql',
  generates: {
    'libs/frontend/data-access/src/graphql/generated/': { preset: 'client' },
  },
} satisfies CodegenConfig;
