import { Module } from '@nestjs/common';
import { DatabaseModule } from '@workspace/backend-database';
import { CatalogResolver } from './catalog.resolver';

@Module({
  imports: [DatabaseModule],
  providers: [CatalogResolver],
})
export class CatalogGraphqlModule {}
