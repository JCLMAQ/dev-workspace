import 'dotenv/config';
import { definePrismaConfig } from 'prisma/config';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';

export default definePrismaConfig({
  orm: ormConfig({
    contract: './libs/backend/database/src/contract.prisma',
    db: { connection: process.env.DATABASE_URL! },
  }),
});
