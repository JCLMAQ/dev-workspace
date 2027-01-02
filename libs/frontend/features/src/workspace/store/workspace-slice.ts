import type { MessageKey } from '@workspace/frontend-ui/i18n';

export type WorkspaceState = {
  view: 'dashboard' | 'projects' | 'security';
  guestView: 'home' | 'login';
  notice: MessageKey | '';
  busy: boolean;
  error: MessageKey | '';
};

export const initialState: WorkspaceState = {
  view: 'projects',
  guestView: 'home',
  notice: '',
  busy: false,
  error: '',
};
