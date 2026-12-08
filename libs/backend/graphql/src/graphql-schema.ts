import { CatalogResolver } from './catalog/catalog.resolver';
import { domainModelTypes } from './models/domain-models';
import { ProjectsResolver } from './projects/projects.resolver';

export const graphqlResolvers = [ProjectsResolver, CatalogResolver];
export const graphqlBuildOptions = { orphanedTypes: domainModelTypes };
