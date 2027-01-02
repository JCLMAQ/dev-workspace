import { patchState, signalStoreFeature, type, withMethods } from '@ngrx/signals';
import type { RequestAction, RequestMethods } from '../../iam/store/iam-request-store-methods';
import type { AccessState, Mode } from './iam-access-slice';
import type { withIamAccessMutations } from './iam-access-store-mutations';

type Mutations = ReturnType<typeof withIamAccessMutations>['methods'];

export const withIamAccessMethods = signalStoreFeature(
  { state: type<AccessState>(), methods: type<RequestMethods & Mutations>() },
  withMethods(store => {
    const run = (action: RequestAction) =>
      store._run(action, {
        400:
          store.mode() === 'reset' || store.mode() === 'validate' ? 'invalidCode' : 'invalidInput',
        401: 'invalidCredentials',
        409: 'accountExists',
        429: 'tooManyAttempts',
        503: 'mailUnavailable',
      });
    return {
      show(mode: Mode) {
        patchState(store, { mode, notice: '', error: '' });
      },
      authenticate(email: string, password: string, code: string) {
        return run(() => store._authenticate({ email, password, code }));
      },
      forgot(email: string) {
        return run(() => store._forgot(email));
      },
      submitCode(token: string, password: string) {
        return run(() => store._submitCode({ token, password, reset: store.mode() === 'reset' }));
      },
    };
  }),
);
