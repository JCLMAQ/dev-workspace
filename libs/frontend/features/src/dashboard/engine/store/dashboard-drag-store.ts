import { computed, inject, isDevMode } from '@angular/core';
import { withDevtools, withDevToolsStub } from '@ngrx-toolkit/core';
import { signalStore, signalStoreFeature, withComputed, withProps, withState } from '@ngrx/signals';
import { I18n } from '@workspace/frontend-ui/i18n';
import { initialState } from './dashboard-drag-slice';
import { withDashboardDragMethods } from './dashboard-drag-store-methods';
export type * from './dashboard-drag-slice';

const withBase = signalStoreFeature(
  withState(initialState),
  withProps(() => ({ _i18n: inject(I18n) })),
  withComputed(store => ({
    dragging: computed(() => store.active() && store.mode() !== 'resize'),
    resizing: computed(() => store.active() && store.mode() === 'resize'),
    keyboardLifted: computed(
      () =>
        store.active() && store.inputKind() === 'keyboard' && store.keyboardPhase() === 'lifted',
    ),
    keyboardActiveWidgetId: computed(() => {
      if (!(
        store.active() &&
        store.inputKind() === 'keyboard' &&
        store.keyboardPhase() === 'lifted'
      )) {
        return null;
      }
      return store.preview()?.widgetId ?? null;
    }),
    ghostPosition: computed(() => {
      const preview = store.preview();
      if (!preview || store.mode() === 'resize') {
        return null;
      }
      return {
        widgetId: preview.widgetId,
        x: preview.ghostX,
        y: preview.ghostY,
        width: preview.ghostWidthPx,
        height: preview.ghostHeightPx,
        valid: preview.valid,
      };
    }),
    showDragGhost: computed(() => store.preview() !== null && store.mode() !== 'resize'),
    activeWidgetDisplacement: computed(() => {
      const preview = store.preview();
      const mode = store.mode();
      if (!preview || mode === 'add' || mode === 'resize') {
        return null;
      }
      return {
        widgetId: preview.widgetId,
        offsetX: preview.activeOffsetX,
        offsetY: preview.activeOffsetY,
      };
    }),
    candidateCell: computed(() => {
      const preview = store.preview();
      if (!preview || store.mode() === 'resize') {
        return null;
      }
      return {
        column: preview.candidateColumn,
        row: preview.candidateRow,
        valid: preview.valid,
      };
    }),
    displaced: computed(() => store.displacedWidgets()),
    liveAnnouncement: computed(() => store.announcement()),
  })),
);

export const DashboardDragCoordinator = signalStore(
  withBase,
  (isDevMode() ? withDevtools : withDevToolsStub)('DashboardDragCoordinator'),
  withDashboardDragMethods,
);

export type DashboardDragCoordinatorInstance = InstanceType<typeof DashboardDragCoordinator>;
