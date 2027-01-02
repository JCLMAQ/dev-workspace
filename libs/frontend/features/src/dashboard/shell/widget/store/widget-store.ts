import { DestroyRef, inject, Injector, isDevMode } from '@angular/core';
import { withDevtools, withDevToolsStub } from '@ngrx-toolkit/core';
import {
  signalStore,
  signalStoreFeature,
  withComputed,
  withHooks,
  withProps,
  withState,
} from '@ngrx/signals';
import { I18n } from '@workspace/frontend-ui/i18n';
import { DashboardDragCoordinator } from '../../../engine/store/dashboard-drag-store';
import { DashboardPersistenceStore } from '../../../engine/store/dashboard-persistence-store';
import { DashboardViewStore } from '../../../engine/store/dashboard-view-store';
import { widgetComputed } from './widget-computed';
import { initialState } from './widget-slice';
import { withWidgetMethods } from './widget-store-methods';

const withBase = signalStoreFeature(
  withState(initialState),
  withProps(() => ({
    _persistenceStore: inject(DashboardPersistenceStore),
    _viewStore: inject(DashboardViewStore),
    _i18n: inject(I18n),
    _dragCoordinator: inject(DashboardDragCoordinator),
    _injector: inject(Injector),
  })),

  withComputed(widgetComputed),
);

export const WidgetStore = signalStore(
  withBase,
  (isDevMode() ? withDevtools : withDevToolsStub)('WidgetStore'),
  withWidgetMethods,
  withHooks({
    onInit(store) {
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        store.setReducedMotion(mediaQuery.matches);
        const updateMotion = (event: MediaQueryListEvent) => store.setReducedMotion(event.matches);
        mediaQuery.addEventListener('change', updateMotion);
        inject(DestroyRef).onDestroy(() => mediaQuery.removeEventListener('change', updateMotion));
      }
    },
  }),
);
