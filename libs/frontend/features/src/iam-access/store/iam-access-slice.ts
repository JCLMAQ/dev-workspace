import { initialState as request, type RequestState } from '../../iam/store/iam-request-slice';

export type Mode = 'login' | 'register' | 'forgot' | 'reset' | 'validate';
export type AccessState = RequestState & { mode: Mode };
export const initialState: AccessState = { ...request, mode: 'login' };
