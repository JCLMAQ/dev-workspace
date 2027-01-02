import { concatOp, rxMutation, withMutations } from '@ngrx-toolkit/core';
import { signalStoreFeature, type } from '@ngrx/signals';
import { from } from 'rxjs';
import type { DashboardLayoutDocument } from '../../dashboard.model';
import type { DashboardService } from '../../dashboard.service';

export const withDashboardPersistenceMutations = signalStoreFeature(
  { props: type<{ _dataService: DashboardService }>() },
  withMutations(({ _dataService }) => ({
    _saveLayout: rxMutation({
      operator: concatOp,
      operation: (layout: DashboardLayoutDocument) => from(_dataService.saveLayout(layout)),
    }),
  })),
);
