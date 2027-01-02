import { inject } from '@angular/core';
import { signalStore, signalStoreFeature, withProps, withState } from '@ngrx/signals';
import { RestApi } from '@workspace/frontend-data-access/rest/api';
import { withIamRequest } from '../../iam/store/iam-request-store-methods';
import { initialState } from './iam-access-slice';
import { withIamAccessMethods } from './iam-access-store-methods';
import { withIamAccessMutations } from './iam-access-store-mutations';

const withAccessData = signalStoreFeature(
  withState(initialState),
  withProps(() => ({ _rest: inject(RestApi) })),
);

export const IamAccessStore = signalStore(
  withAccessData,
  withIamRequest,
  withIamAccessMutations,
  withIamAccessMethods,
);
