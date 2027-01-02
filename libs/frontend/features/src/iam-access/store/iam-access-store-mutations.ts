import { exhaustOp, rxMutation, withMutations } from '@ngrx-toolkit/core';
import { patchState, signalStoreFeature, type } from '@ngrx/signals';
import type { RestApi } from '@workspace/frontend-data-access/rest/api';
import { map } from 'rxjs';
import type { AccessState } from './iam-access-slice';

export const withIamAccessMutations = signalStoreFeature(
  { state: type<AccessState>(), props: type<{ _rest: RestApi }>() },
  withMutations(store => ({
    _authenticate: rxMutation({
      operator: exhaustOp,
      operation: ({ email, password, code }: { email: string; password: string; code: string }) =>
        store._rest
          .authenticate(
            store.mode() === 'register' ? 'register' : 'login',
            { email, password },
            code,
          )
          .pipe(map(() => undefined)),
    }),
    _forgot: rxMutation({
      operator: exhaustOp,
      operation: (email: string) => store._rest.forgotPassword(email),
      onSuccess: () => patchState(store, { mode: 'reset', notice: 'recoveryRequested' }),
    }),
    _submitCode: rxMutation({
      operator: exhaustOp,
      operation: ({
        token,
        password,
        reset,
      }: {
        token: string;
        password: string;
        reset: boolean;
      }) =>
        reset ? store._rest.resetPassword(token, password) : store._rest.validateAccount(token),
      onSuccess: (_, { reset }) =>
        patchState(store, {
          mode: 'login',
          notice: reset ? 'passwordReset' : 'addressValidated',
        }),
    }),
  })),
);
