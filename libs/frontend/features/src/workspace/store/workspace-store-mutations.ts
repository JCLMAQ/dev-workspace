import { rxMutation, switchOp, withMutations } from '@ngrx-toolkit/core';
import { signalStoreFeature, type } from '@ngrx/signals';
import type { ProjectsApi } from '@workspace/frontend-data-access/graphql/api';
import type { RestApi } from '@workspace/frontend-data-access/rest/api';
import type { ThemeColor } from '@workspace/shared-types';
import { map, take } from 'rxjs';

export const withWorkspaceMutations = signalStoreFeature(
  { props: type<{ _api: ProjectsApi; _rest: RestApi }>() },
  withMutations(({ _api, _rest }) => ({
    // Commands reject duplicates within a session. A new session supersedes the old one.
    _createProject: rxMutation({
      operator: switchOp,
      operation: (name: string) =>
        _api.create(name).pipe(
          take(1),
          map(() => undefined),
        ),
    }),
    _saveTheme: rxMutation({
      operator: switchOp,
      operation: (color: ThemeColor) => _rest.saveThemeColor(color),
    }),
  })),
);
