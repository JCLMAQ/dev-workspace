import type { CreatedApiKey, TotpEnrollment } from '@workspace/frontend-data-access/rest/api';
import { initialState as request, type RequestState } from '../../iam/store/iam-request-slice';

export type SettingsState = RequestState & {
  enrollment: TotpEnrollment | null;
  createdKey: CreatedApiKey | null;
};

export const initialState: SettingsState = { ...request, enrollment: null, createdKey: null };
