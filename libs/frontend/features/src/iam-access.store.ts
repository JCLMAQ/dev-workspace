import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { RestApi } from '@workspace/frontend-data-access/rest/api';
import { withIamRequest } from './iam-request';

type Mode = 'login' | 'register' | 'forgot' | 'reset' | 'validate';

export const IamAccessStore = signalStore(
  withIamRequest(),
  withState<{ mode: Mode }>({ mode: 'login' }),
  withMethods((store, rest = inject(RestApi)) => {
    const run = (action: () => Promise<void>) => store._run(action, {
      400: store.mode() === 'reset' || store.mode() === 'validate' ? 'invalidCode' : 'invalidInput',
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
        const mode = store.mode() === 'register' ? 'register' : 'login';
        return run(async () => {
          await firstValueFrom(rest.authenticate(mode, { email, password }, code));
        });
      },
      forgot(email: string) {
        return run(async () => {
          await firstValueFrom(rest.forgotPassword(email));
          patchState(store, { mode: 'reset', notice: 'recoveryRequested' });
        });
      },
      submitCode(token: string, password: string) {
        return run(async () => {
          if (store.mode() === 'reset') {
            await firstValueFrom(rest.resetPassword(token, password));
            patchState(store, { mode: 'login', notice: 'passwordReset' });
          } else {
            await firstValueFrom(rest.validateAccount(token));
            patchState(store, { mode: 'login', notice: 'addressValidated' });
          }
        });
      },
    };
  }),
);
