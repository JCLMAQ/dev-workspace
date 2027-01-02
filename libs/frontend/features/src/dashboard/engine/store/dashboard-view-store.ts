import { computed, inject, isDevMode } from '@angular/core';
import { signalStore, signalStoreFeature, withComputed, withProps, withState } from '@ngrx/signals';
import { calculateGridOverlayRowCount, GRID_COLUMNS } from '../grid/dashboard-grid.helper';
import { DashboardDragCoordinator } from './dashboard-drag-store';
import { DashboardPersistenceStore } from './dashboard-persistence-store';
import { withDevtools, withDevToolsStub, withMapper } from '@ngrx-toolkit/core';
import { initialState, type DashboardViewState } from './dashboard-view-slice';
import { withDashboardViewMethods } from './dashboard-view-store-methods';

const withBase = signalStoreFeature(
  withState(initialState),
  withProps(() => ({
    _persistenceStore: inject(DashboardPersistenceStore),
    _dragCoordinator: inject(DashboardDragCoordinator),
  })),
  withComputed(store => {
    const dragCoordinator = store._dragCoordinator;
    const layoutMode = computed(() => store.gridMetrics().layoutMode);
    const gridColumnTemplate = computed(() => `repeat(${GRID_COLUMNS}, minmax(0, 1fr))`);
    const gridAutoRows = computed(() => `${store.gridMetrics().rowTrackPx}px`);
    const overlayRowCount = computed(() =>
      calculateGridOverlayRowCount(store.gridContainerHeight(), store.gridMetrics().rowTrackPx),
    );
    const displacementMap = computed(() => {
      const map = new Map<number, { offsetX: number; offsetY: number }>();
      for (const displaced of dragCoordinator.displaced()) {
        map.set(displaced.widgetId, {
          offsetX: displaced.offsetX,
          offsetY: displaced.offsetY,
        });
      }
      const active = dragCoordinator.activeWidgetDisplacement();
      if (active) {
        map.set(active.widgetId, {
          offsetX: active.offsetX,
          offsetY: active.offsetY,
        });
      }
      return map;
    });

    return {
      layoutMode,
      showGridOverlay: computed(() => store.gridInteractionCount() > 0),
      gridColumnTemplate,
      gridAutoRows,
      overlayRowCount,
      displacementMap,
    };
  }),
);

export const DashboardViewStore = signalStore(
  withBase,
  (isDevMode() ? withDevtools : withDevToolsStub)(
    'DashboardViewStore',
    withMapper<DashboardViewState>(state => ({
      ...state,
      containerElement: !!state.containerElement,
    })),
  ),
  withDashboardViewMethods,
);
