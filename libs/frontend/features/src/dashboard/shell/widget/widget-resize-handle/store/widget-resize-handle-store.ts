import { inject, isDevMode } from '@angular/core';
import { withDevtools, withDevToolsStub } from '@ngrx-toolkit/core';
import { signalStore, signalStoreFeature, withProps, withState } from '@ngrx/signals';
import { WidgetStore } from '../../store/widget-store';
import { initialState } from './widget-resize-handle-slice';
import { withWidgetResizeHandleMethods } from './widget-resize-handle-store-methods';

const withBase = signalStoreFeature(
  withState(initialState),
  withProps(() => ({ _widgetStore: inject(WidgetStore) })),
);

export const WidgetResizeHandleStore = signalStore(
  withBase,
  (isDevMode() ? withDevtools : withDevToolsStub)('WidgetResizeHandleStore'),
  withWidgetResizeHandleMethods,
);
