import { CatalogResolver } from './catalog/catalog.resolver';
import { domainModelTypes } from './models/domain-models';
import { ProjectsResolver } from './projects/projects.resolver';
import { UsersResolver } from './users/users.resolver';

export const graphqlResolvers = [ProjectsResolver, CatalogResolver, UsersResolver];
export const graphqlBuildOptions = { orphanedTypes: domainModelTypes };
