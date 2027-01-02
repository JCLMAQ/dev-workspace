import { inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import type { MessageKey } from '@workspace/frontend-ui/i18n';
import {
  RestApi, type ApiKeySummary, type CreatedApiKey, type TotpEnrollment,
} from '@workspace/frontend-data-access/rest/api';
import { withIamRequest } from './iam-request';

type SettingsState = {
  enrollment: TotpEnrollment | null;
  createdKey: CreatedApiKey | null;
  keys: ApiKeySummary[] | null;
};

export const IamSettingsStore = signalStore(
  withIamRequest(),
  withState<SettingsState>({ enrollment: null, createdKey: null, keys: null }),
  withComputed(store => ({
    enrollmentKey: () => {
      const pending = store.enrollment();
      return pending ? new URL(pending.uri).searchParams.get('secret') : null;
    },
  })),
  withMethods((store, rest = inject(RestApi)) => {
    const run = (action: () => Promise<void>, invalid: MessageKey = 'requestFailed') =>
      store._run(action, {
        400: invalid, 401: invalid, 403: 'verifyBeforeKey',
        429: 'tooManyAttempts', 503: 'serviceUnavailable',
      }, invalid);

    async function refreshKeys() {
      patchState(store, { keys: await firstValueFrom(rest.apiKeys()) });
    }

    return {
      requestValidation() {
        return run(async () => {
          await firstValueFrom(rest.requestValidation());
          patchState(store, { notice: 'validationSent' });
        });
      },
      validate(code: string) {
        return run(async () => {
          await firstValueFrom(rest.validateAccount(code));
          patchState(store, { notice: 'addressValidated' });
        }, 'invalidValidation');
      },
      startTotp(password: string) {
        return run(async () => {
          patchState(store, { enrollment: await firstValueFrom(rest.startTotp(password)) });
        }, 'invalidTotpSetup');
      },
      confirmTotp(code: string) {
        const pending = store.enrollment();
        if (!pending) return false;
        return run(async () => {
          await firstValueFrom(rest.confirmTotp(pending.enrollment, code));
          patchState(store, { enrollment: null });
        }, 'invalidTotpConfirmation');
      },
      cancelTotp() {
        patchState(store, { enrollment: null, error: '' });
      },
      loadKeys() {
        return run(refreshKeys);
      },
      createKey() {
        return run(async () => {
          patchState(store, { createdKey: await firstValueFrom(rest.createApiKey()) });
          await refreshKeys();
          patchState(store, { notice: 'keyCreated' });
        });
      },
      hideKey() {
        patchState(store, { createdKey: null });
      },
      revokeKey(id: string) {
        return run(async () => {
          await firstValueFrom(rest.revokeApiKey(id));
          patchState(store, ({ keys, createdKey }) => ({
            keys: keys?.filter(key => key.uuid !== id) ?? null,
            createdKey: createdKey?.id === id ? null : createdKey,
            notice: 'keyRevoked' as const,
          }));
        });
      },
    };
  }),
);
