import { defineConfig } from '@prisma/orm-postgres/config';
import 'dotenv/config';
import { definePrismaConfig } from 'prisma/config';

export default definePrismaConfig({
  skills: { agents: ['agents'] },
  orm: defineConfig({
    contract: './prisma/**/*.prisma',
    output: './libs/backend/database/src/generated',
    migrations: { dir: './prisma/migrations' },
    db: { connection: process.env['DATABASE_URL'] },
  }),
});
