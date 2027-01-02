import { computed, inject } from '@angular/core';
import { withEntityResources } from '@ngrx-toolkit/core';
import { signalStore, signalStoreFeature, withComputed, withProps, withState } from '@ngrx/signals';
import { RestApi } from '@workspace/frontend-data-access/rest/api';
import { map } from 'rxjs';
import { withIamRequest } from '../../iam/store/iam-request-store-methods';
import { collectionResource } from '../../shared/services/collection-resource';
import { initialState } from './iam-settings-slice';
import { withIamSettingsMethods } from './iam-settings-store-methods';
import { withIamSettingsMutations } from './iam-settings-store-mutations';

const withSettingsData = signalStoreFeature(
  withState(initialState),
  withProps(() => {
    const _rest = inject(RestApi);
    const _keys = collectionResource(() =>
      _rest.apiKeys().pipe(map(keys => keys.map(key => ({ ...key, id: key.uuid })))),
    );
    return { _rest, _keys };
  }),
  withEntityResources(({ _keys }) => ({ keys: _keys.ref })),
  withComputed(store => ({
    keys: computed(() => (store.keysHasValue() ? store.keysEntities() : null)),
    enrollmentKey: computed(() => {
      const pending = store.enrollment();
      return pending ? new URL(pending.uri).searchParams.get('secret') : null;
    }),
  })),
);

export const IamSettingsStore = signalStore(
  withSettingsData,
  withIamRequest,
  withIamSettingsMutations,
  withIamSettingsMethods,
);
