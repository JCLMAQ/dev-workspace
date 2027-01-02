import { patchState, signalStoreFeature, type, withMethods } from '@ngrx/signals';
import type { MessageKey } from '@workspace/frontend-ui/i18n';
import type { RequestAction, RequestMethods } from '../../iam/store/iam-request-store-methods';
import type { SettingsState } from './iam-settings-slice';
import type { Keys, withIamSettingsMutations } from './iam-settings-store-mutations';

type Mutations = ReturnType<typeof withIamSettingsMutations>['methods'];

export const withIamSettingsMethods = signalStoreFeature(
  {
    state: type<SettingsState>(),
    methods: type<RequestMethods & Mutations>(),
    props: type<{ _keys: Keys }>(),
  },
  withMethods(store => {
    const run = (action: RequestAction, invalid: MessageKey = 'requestFailed') =>
      store._run(
        action,
        {
          400: invalid,
          401: invalid,
          403: 'verifyBeforeKey',
          429: 'tooManyAttempts',
          503: 'serviceUnavailable',
        },
        invalid,
      );

    return {
      requestValidation: () => run(() => store._requestValidation(undefined)),
      validate: (code: string) => run(() => store._validate(code), 'invalidValidation'),
      startTotp: (password: string) => run(() => store._startTotp(password), 'invalidTotpSetup'),
      confirmTotp(code: string) {
        const pending = store.enrollment();
        if (!pending) return false;
        return run(
          () => store._confirmTotp({ enrollment: pending.enrollment, code }),
          'invalidTotpConfirmation',
        );
      },
      cancelTotp() {
        patchState(store, { enrollment: null, error: '' });
      },
      loadKeys: () => run(store._keys.load),
      createKey() {
        return run(async () => {
          const result = await store._createKey(undefined);
          if (result.status !== 'success') return result;
          await store._keys.load();
          patchState(store, { notice: 'keyCreated' });
        });
      },
      hideKey() {
        patchState(store, { createdKey: null });
      },
      revokeKey: (id: string) => run(() => store._revokeKey(id)),
    };
  }),
);
