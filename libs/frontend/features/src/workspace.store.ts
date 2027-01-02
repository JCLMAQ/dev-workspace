import { inject, linkedSignal } from '@angular/core';
import { patchState, signalStore, withComputed, withLinkedState, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { ProjectsApi, type ProjectsQuery } from '@workspace/frontend-data-access/graphql/api';
import { RestApi } from '@workspace/frontend-data-access/rest/api';
import type { MessageKey } from '@workspace/frontend-ui/i18n';
import type { ProjectSummary, ThemeColor } from '@workspace/shared-types';
import { clearDashboardData } from './dashboard/dashboard-storage';

type WorkspaceState = {
  view: 'dashboard' | 'projects' | 'security';
  guestView: 'home' | 'login';
  notice: MessageKey | '';
  projects: ProjectsQuery['projects'];
  restProjects: ProjectSummary[] | null;
  busy: boolean;
  error: MessageKey | '';
};

const initialState: WorkspaceState = {
  view: 'projects', guestView: 'home', notice: '', projects: [], restProjects: null,
  busy: false, error: '',
};

export const WorkspaceStore = signalStore(
  withState(initialState),
  withComputed((_, rest = inject(RestApi)) => ({
    authenticated: () => !!rest.token(),
    accountThemeColor: rest.accountThemeColor,
  })),
  withLinkedState((_, rest = inject(RestApi)) => ({
    savingThemeColor: linkedSignal({ source: rest.sessionGeneration, computation: () => false }),
    themeColorError: linkedSignal({ source: rest.sessionGeneration, computation: (): MessageKey | '' => '' }),
  })),
  withMethods((store, rest = inject(RestApi), api = inject(ProjectsApi)) => {
    function signOut(totpActivated = false) {
      rest.signOut();
      clearDashboardData();
      patchState(store, { ...initialState, guestView: totpActivated ? 'login' : 'home',
        notice: totpActivated ? 'totpActivated' : '' });
    }

    async function refresh(generation: number) {
      const { data } = await firstValueFrom(api.list());
      if (generation === rest.sessionGeneration()) patchState(store, { projects: data?.projects ?? [] });
    }

    async function run(action: (generation: number) => Promise<void>) {
      if (store.busy()) return false;
      const generation = rest.sessionGeneration();
      patchState(store, { busy: true, error: '' });
      try {
        await action(generation);
        return generation === rest.sessionGeneration();
      } catch (error) {
        // Un échec du renouvellement peut déjà avoir fermé la session.
        if (generation !== rest.sessionGeneration() && rest.token()) return false;
        const response = error as { status?: number; errors?: Array<{ extensions?: { code?: string } }> };
        if (response?.errors?.[0]?.extensions?.code === 'UNAUTHENTICATED' || response?.status === 401) {
          signOut();
          patchState(store, { guestView: 'login', error: 'sessionExpired' });
        } else {
          patchState(store, { error: 'operationFailed' });
        }
        return false;
      } finally {
        if (generation === rest.sessionGeneration() || !rest.token()) patchState(store, { busy: false });
      }
    }

    return {
      signOut,
      show(view: WorkspaceState['view']) {
        patchState(store, { view, error: '' });
      },
      showGuest(guestView: WorkspaceState['guestView']) {
        patchState(store, { guestView });
      },
      onAuthenticated() {
        patchState(store, initialState);
        return run(refresh);
      },
      async create(name: string) {
        // La création est définitive même si la relecture de la liste échoue.
        let created = false;
        await run(async generation => {
          await firstValueFrom(api.create(name));
          if (generation !== rest.sessionGeneration()) return;
          created = true;
          patchState(store, { restProjects: null });
          await refresh(generation);
        });
        return created;
      },
      loadRest() {
        return run(async generation => {
          const restProjects = await firstValueFrom(rest.projects());
          if (generation === rest.sessionGeneration()) patchState(store, { restProjects });
        });
      },
      async saveThemeColor(color: ThemeColor) {
        if (store.savingThemeColor()) return;
        const generation = rest.sessionGeneration();
        patchState(store, { savingThemeColor: true, themeColorError: '' });
        try {
          await firstValueFrom(rest.saveThemeColor(color));
        } catch {
          if (generation === rest.sessionGeneration()) patchState(store, { themeColorError: 'themeSaveError' });
        } finally {
          if (generation === rest.sessionGeneration()) patchState(store, { savingThemeColor: false });
        }
      },
    };
  }),
);
