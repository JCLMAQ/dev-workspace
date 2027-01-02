import { HttpErrorResponse } from '@angular/common/http';
import type { MutationResult } from '@ngrx-toolkit/core';
import { patchState, signalStoreFeature, type, withMethods } from '@ngrx/signals';
import type { MessageKey } from '@workspace/frontend-ui/i18n';
import { type RequestState } from './iam-request-slice';

export type RequestAction = () => Promise<MutationResult<void> | void>;
export type RequestMethods = {
  _run(
    action: RequestAction,
    messages: Partial<Record<number, MessageKey>>,
    fallback?: MessageKey,
  ): Promise<boolean>;
};

export const withIamRequest = signalStoreFeature(
  { state: type<RequestState>() },
  withMethods(store => ({
    async _run(
      action: RequestAction,
      messages: Partial<Record<number, MessageKey>>,
      fallback: MessageKey = 'requestFailed',
    ): Promise<boolean> {
      if (store.busy()) return false;
      patchState(store, { busy: true, notice: '', error: '' });
      try {
        const result = await action();
        if (result?.status === 'error') throw result.error;
        return !result || result.status === 'success';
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
