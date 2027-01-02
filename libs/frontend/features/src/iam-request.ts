import { HttpErrorResponse } from '@angular/common/http';
import { patchState, signalStoreFeature, withMethods, withState } from '@ngrx/signals';
import type { MessageKey } from '@workspace/frontend-ui/i18n';

type RequestState = { busy: boolean; notice: MessageKey | ''; error: MessageKey | '' };

export function withIamRequest() {
  return signalStoreFeature(
    withState<RequestState>({ busy: false, notice: '', error: '' }),
    withMethods(store => ({
      async _run(action: () => Promise<void>, messages: Partial<Record<number, MessageKey>>,
        fallback: MessageKey = 'requestFailed'): Promise<boolean> {
        if (store.busy()) return false;
        patchState(store, { busy: true, notice: '', error: '' });
        try {
          await action();
          return true;
        } catch (error) {
          const status = error instanceof HttpErrorResponse ? error.status : 0;
          patchState(store, { error: messages[status] ?? fallback });
          return false;
        } finally {
          patchState(store, { busy: false });
        }
      },
    })),
  );
}
