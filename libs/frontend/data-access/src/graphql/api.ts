import { Injectable, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { CreateProjectDocument, ProjectsDocument } from './generated/graphql';

@Injectable({ providedIn: 'root' })
export class ProjectsApi {
  private readonly apollo = inject(Apollo);

  list() {
    return this.apollo.query({ query: ProjectsDocument, fetchPolicy: 'no-cache' });
  }

  create(name: string) {
    return this.apollo.mutate({
      mutation: CreateProjectDocument,
      variables: { name },
      fetchPolicy: 'no-cache',
    });
  }
}

export type { ProjectsQuery } from './generated/graphql';
