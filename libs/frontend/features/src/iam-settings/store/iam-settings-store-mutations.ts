import { exhaustOp, rxMutation, withMutations } from '@ngrx-toolkit/core';
import { patchState, signalStoreFeature, type } from '@ngrx/signals';
import type { ApiKeySummary, RestApi } from '@workspace/frontend-data-access/rest/api';
import { map, tap } from 'rxjs';
import type { collectionResource } from '../../shared/services/collection-resource';
import type { SettingsState } from './iam-settings-slice';

export type Keys = ReturnType<typeof collectionResource<ApiKeySummary & { id: string }>>;

export const withIamSettingsMutations = signalStoreFeature(
  { state: type<SettingsState>(), props: type<{ _rest: RestApi; _keys: Keys }>() },
  withMutations(store => ({
    _requestValidation: rxMutation({
      operator: exhaustOp,
      operation: () => store._rest.requestValidation(),
      onSuccess: () => patchState(store, { notice: 'validationSent' }),
    }),
    _validate: rxMutation({
      operator: exhaustOp,
      operation: (code: string) => store._rest.validateAccount(code),
      onSuccess: () => patchState(store, { notice: 'addressValidated' }),
    }),
    // Keep secrets only in the dismissible view state, never in the mutation result.
    _startTotp: rxMutation({
      operator: exhaustOp,
      operation: (password: string) =>
        store._rest.startTotp(password).pipe(
          tap(enrollment => patchState(store, { enrollment })),
          map(() => undefined),
        ),
    }),
    _confirmTotp: rxMutation({
      operator: exhaustOp,
      operation: ({ enrollment, code }: { enrollment: string; code: string }) =>
        store._rest.confirmTotp(enrollment, code),
      onSuccess: () => patchState(store, { enrollment: null }),
    }),
    _createKey: rxMutation({
      operator: exhaustOp,
      operation: () =>
        store._rest.createApiKey().pipe(
          tap(createdKey => patchState(store, { createdKey })),
          map(() => undefined),
        ),
    }),
    _revokeKey: rxMutation({
      operator: exhaustOp,
      operation: (id: string) => store._rest.revokeApiKey(id),
      onSuccess: (_, id) => {
        store._keys.ref.update(keys => keys?.filter(key => key.id !== id));
        patchState(store, {
          createdKey: store.createdKey()?.id === id ? null : store.createdKey(),
          notice: 'keyRevoked',
        });
      },
    }),
  })),
);
