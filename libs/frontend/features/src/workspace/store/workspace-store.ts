import { computed, inject, linkedSignal } from '@angular/core';
import { withEntityResources } from '@ngrx-toolkit/core';
import {
  signalStore,
  signalStoreFeature,
  withComputed,
  withLinkedState,
  withProps,
  withState,
} from '@ngrx/signals';
import { ProjectsApi } from '@workspace/frontend-data-access/graphql/api';
import { RestApi } from '@workspace/frontend-data-access/rest/api';
import type { MessageKey } from '@workspace/frontend-ui/i18n';
import { map } from 'rxjs';
import { collectionResource } from '../../shared/services/collection-resource';
import { initialState } from './workspace-slice';
import { withWorkspaceMethods } from './workspace-store-methods';
import { withWorkspaceMutations } from './workspace-store-mutations';

const withWorkspaceData = signalStoreFeature(
  withState(initialState),
  withProps(() => {
    const _api = inject(ProjectsApi);
    const _rest = inject(RestApi);
    return {
      _api,
      _rest,
      _projects: collectionResource(() =>
        _api.list().pipe(map(({ data }) => data?.projects ?? [])),
      ),
      _summary: collectionResource(() => _rest.projects()),
    };
  }),
  withEntityResources(({ _projects, _summary }) => ({
    projects: _projects.ref,
    summaries: _summary.ref,
  })),
  withComputed(({ _rest, projectsEntities, summariesEntities, summariesValue }) => ({
    authenticated: computed(() => !!_rest.token()),
    accountThemeColor: _rest.accountThemeColor,
    projects: computed(() => projectsEntities()),
    restProjects: computed(() => (summariesValue() !== undefined ? summariesEntities() : null)),
  })),
  withLinkedState(({ _rest }) => ({
    savingThemeColor: linkedSignal({ source: _rest.sessionGeneration, computation: () => false }),
    themeColorError: linkedSignal({
      source: _rest.sessionGeneration,
      computation: (): MessageKey | '' => '',
    }),
  })),
);

export const WorkspaceStore = signalStore(
  withWorkspaceData,
  withWorkspaceMutations,
  withWorkspaceMethods,
);
