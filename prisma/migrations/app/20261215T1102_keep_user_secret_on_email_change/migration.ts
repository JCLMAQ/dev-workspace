#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/406d53166bb701b25acd24436c5941f4311ed67f502b2fc38da4094c4ed16840/contract';
import endContract from '../../snapshots/406d53166bb701b25acd24436c5941f4311ed67f502b2fc38da4094c4ed16840/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/dcf17d4b9ea616f61df0b0465cea362f8e767fe7c2a1d57683a751fb3540e776/contract';
import startContract from '../../snapshots/dcf17d4b9ea616f61df0b0465cea362f8e767fe7c2a1d57683a751fb3540e776/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'UserSecret',
        constraint: 'UserSecret_userId_fkey',
        kind: 'foreignKey',
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'UserSecret',
        foreignKey: {
          name: 'UserSecret_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['email'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
