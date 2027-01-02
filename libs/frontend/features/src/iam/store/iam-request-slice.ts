import type { MessageKey } from '@workspace/frontend-ui/i18n';

export type RequestState = { busy: boolean; notice: MessageKey | ''; error: MessageKey | '' };

export const initialState: RequestState = { busy: false, notice: '', error: '' };
