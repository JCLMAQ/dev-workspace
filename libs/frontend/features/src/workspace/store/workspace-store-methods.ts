import type { withWorkspaceMutations } from './workspace-store-mutations';
import { patchState, signalStoreFeature, type, withMethods } from '@ngrx/signals';
import { RestApi } from '@workspace/frontend-data-access/rest/api';
import type { MessageKey } from '@workspace/frontend-ui/i18n';
import type { ThemeColor } from '@workspace/shared-types';
import { clearDashboardData } from '../../dashboard/dashboard-storage';
import { initialState, type WorkspaceState } from './workspace-slice';

type CollectionCommands = { load(): Promise<void>; reset(): void };

export const withWorkspaceMethods = signalStoreFeature(
  {
    state: type<WorkspaceState & { savingThemeColor: boolean; themeColorError: MessageKey | '' }>(),
    props: type<{
      _rest: RestApi;
      _projects: CollectionCommands;
      _summary: CollectionCommands;
    }>(),
    methods: type<ReturnType<typeof withWorkspaceMutations>['methods']>(),
  },
  withMethods(store => {
    const { _rest: rest, _projects, _summary } = store;
    let flow = 0;
    function clearCollections() {
      flow++;
      _projects.reset();
      _summary.reset();
    }
    function signOut(totpActivated = false) {
      clearCollections();
      rest.signOut();
      clearDashboardData();
      patchState(store, {
        ...initialState,
        guestView: totpActivated ? 'login' : 'home',
        notice: totpActivated ? 'totpActivated' : '',
      });
    }

    async function run(action: (generation: number) => Promise<void>) {
      if (store.busy()) return false;
      const currentFlow = flow;
      const generation = rest.sessionGeneration();
      patchState(store, { busy: true, error: '' });
      try {
        await action(generation);
        return currentFlow === flow && generation === rest.sessionGeneration();
      } catch (error) {
        // Un échec du renouvellement peut déjà avoir fermé la session.
        if (currentFlow !== flow || (generation !== rest.sessionGeneration() && rest.token()))
          return false;
        const response = error as {
          status?: number;
          errors?: Array<{ extensions?: { code?: string } }>;
        };
        if (
          response?.errors?.[0]?.extensions?.code === 'UNAUTHENTICATED' ||
          response?.status === 401
        ) {
          signOut();
          patchState(store, { guestView: 'login', error: 'sessionExpired' });
        } else {
          patchState(store, { error: 'operationFailed' });
        }
        return false;
      } finally {
        if (currentFlow === flow && (generation === rest.sessionGeneration() || !rest.token()))
          patchState(store, { busy: false });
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
        clearCollections();
        patchState(store, initialState);
        return run(_projects.load);
      },
      async create(name: string) {
        // La création est définitive même si la relecture de la liste échoue.
        let created = false;
        await run(async generation => {
          const result = await store._createProject(name);
          if (result.status === 'error') throw result.error;
          if (result.status !== 'success') return;
          if (generation !== rest.sessionGeneration()) return;
          created = true;
          _summary.reset();
          await _projects.load();
        });
        return created;
      },
      loadRest() {
        return run(_summary.load);
      },
      async saveThemeColor(color: ThemeColor) {
        if (store.savingThemeColor()) return;
        const generation = rest.sessionGeneration();
        patchState(store, { savingThemeColor: true, themeColorError: '' });
        try {
          const result = await store._saveTheme(color);
          if (result.status === 'error') throw result.error;
        } catch {
          if (generation === rest.sessionGeneration())
            patchState(store, { themeColorError: 'themeSaveError' });
        } finally {
          if (generation === rest.sessionGeneration())
            patchState(store, { savingThemeColor: false });
        }
      },
    };
  }),
);
