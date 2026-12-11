import { defineConfig, postgres18, postgresDriver } from '@prisma/orm-postgres/config';
import 'dotenv/config';
import { definePrismaConfig } from 'prisma/config';

export default definePrismaConfig({
  skills: { agents: ['agents'] },
  orm: defineConfig({
    contract: {
      path: './prisma/**/*.prisma',
      requiredCapabilities: [...postgres18, ...postgresDriver],
    },
    output: './libs/backend/database/src/generated',
    migrations: { dir: './prisma/migrations' },
    db: { connection: process.env['DATABASE_URL'] },
  }),
});
