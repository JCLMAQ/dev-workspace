#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/cfca75963ac0f808c1df1c6d185c70235d715cff8a487b8c9d5e4aeb55f55e76/contract';
import startContract from '../../snapshots/cfca75963ac0f808c1df1c6d185c70235d715cff8a487b8c9d5e4aeb55f55e76/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/dcf17d4b9ea616f61df0b0465cea362f8e767fe7c2a1d57683a751fb3540e776/contract';
import endContract from '../../snapshots/dcf17d4b9ea616f61df0b0465cea362f8e767fe7c2a1d57683a751fb3540e776/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Member',
        column: col('userId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.dropNotNull({ schema: 'public', table: 'Member', column: 'passwordHash' }),
      this.addUnique({
        schema: 'public',
        table: 'Member',
        constraint: 'Member_userId_key',
        columns: ['userId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Member',
        foreignKey: {
          name: 'Member_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
