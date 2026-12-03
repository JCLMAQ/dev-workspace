import 'temporal-polyfill/global';
import { Injectable, Module, OnModuleDestroy } from '@nestjs/common';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './generated/contract.d.ts';
import contractJson from './generated/contract.json' with { type: 'json' };

const contract = contractFromJson<Contract>(contractJson);

@Injectable()
export class PrismaService implements OnModuleDestroy {
  readonly db = postgres({ contract, url: databaseUrl() });

  async onModuleDestroy() {
    await this.db.close();
  }
}

function databaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL est requis.');
  return url;
}

@Module({ providers: [PrismaService], exports: [PrismaService] })
export class DatabaseModule {}
