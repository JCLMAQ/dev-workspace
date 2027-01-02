import { I18n } from '@workspace/frontend-ui/i18n';
import {
  inject,
  Injector,
  runInInjectionContext,
  Signal,
} from '@angular/core';

import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';

import { rxMethod } from '@ngrx/signals/rxjs-interop';

import { pipe, tap } from 'rxjs';

import { widgetComputed } from './widget.computed';
import {
  DashboardLayoutItem,
} from '../../dashboard.model';
import { DashboardDragCoordinator } from '../../engine/drag/dashboard-drag.coordinator';
import { keyboardMoveDeltaForKey } from '../../engine/drag/dashboard-keyboard.helper';
import { DashboardPersistenceStore } from '../../engine/stores/dashboard-persistence.store';
import { DashboardViewStore } from '../../engine/stores/dashboard-view.store';
import {
  DashboardGridMetrics,
  LayoutMode,
  ResizeAxis,
  ResizePreview,
} from '../../engine/grid/widget-resize.types';

import { initialState, resolvePlacement } from './widget.state';
import { createResizeStrategies } from './widget-resize-strategies';

export const WidgetStore = signalStore(
  withState(initialState),

  withComputed(widgetComputed),
  withMethods(
    (
      store,

      persistenceStore = inject(DashboardPersistenceStore),

      viewStore = inject(DashboardViewStore),

      i18n = inject(I18n),
      dragCoordinator = inject(DashboardDragCoordinator),

      injector = inject(Injector),
    ) => {
      const applyContext = (context: {
        widgetId: number;
        gridMetrics: DashboardGridMetrics;
        layoutMode: LayoutMode;
        layoutItems: DashboardLayoutItem[];
        mobileWidgets: ReturnType<typeof persistenceStore.mobileWidgets>;
        entityMap: ReturnType<typeof persistenceStore.entityMap>;
      }): void => {
        const {
          widgetId,
          gridMetrics,
          layoutMode,
          layoutItems,
          mobileWidgets,
          entityMap,
        } = context;
        const widget = entityMap[widgetId];
        if (!widget) {
          return;
        }

        const placement = resolvePlacement(
          widgetId,
          layoutMode,
          layoutItems,
          mobileWidgets,
          widget.rows ?? 1,
        );
        const previous = store.widget();
        const widgetChanged = previous?.id !== widget.id;
        const resizeActive = store.activeAxis() !== null;
        const rowsChanged =
          !resizeActive &&
          (widgetChanged || store.previewRows() !== placement.rows);
        const columnsChanged =
          !resizeActive &&
          (widgetChanged || (previous?.columns ?? 1) !== (widget.columns ?? 1));

        patchState(store, {
          widgetId,
          widget,
          gridMetrics,
          row: placement.row,
          column: placement.column,
          layoutMode,
          ...(rowsChanged ? { previewRows: placement.rows } : {}),
          ...(columnsChanged ? { previewColumns: widget.columns ?? 1 } : {}),
        });
      };

      const syncFromContext = rxMethod<{
        widgetId: number;
        gridMetrics: DashboardGridMetrics;
        layoutMode: LayoutMode;
        layoutItems: DashboardLayoutItem[];
        mobileWidgets: ReturnType<typeof persistenceStore.mobileWidgets>;
        entityMap: ReturnType<typeof persistenceStore.entityMap>;
      }>(pipe(tap(applyContext)));

      const initialize = (widgetIdSignal: Signal<number>): void => {
        runInInjectionContext(injector, () => {
          syncFromContext(viewStore.bindWidgetContext(widgetIdSignal));
        });
      };

      const setReducedMotion = (reducedMotion: boolean): void => {
        patchState(store, { reducedMotion });
      };

      const setHovered = (hovered: boolean): void => {
        patchState(store, { hovered });
      };

      const setFocusWithin = (focusWithin: boolean): void => {
        patchState(store, { focusWithin });
      };

      const setTouchSelected = (touchSelected: boolean): void => {
        patchState(store, { touchSelected });
      };

      const openOptions = (): void => {
        patchState(store, { showOptions: true });
      };

      const closeOptions = (): void => {
        patchState(store, { showOptions: false });
      };

      const removeWidget = (): void => {
        const widget = store.widget();

        if (!widget) {
          return;
        }

        persistenceStore.removeWidget(widget.id);
      };

      const resizeAxisStrategies = createResizeStrategies(store);

      const previewResize = (preview: ResizePreview): void => {
        const strategy = resizeAxisStrategies[preview.axis];
        const extentChanged =
          preview.continuousExtentPx !== store.previewExtentPx();
        const spanChanged = preview.snappedSpan !== strategy.readSpan();

        if (!extentChanged && !spanChanged) {
          return;
        }

        patchState(store, {
          ...(extentChanged
            ? { previewExtentPx: preview.continuousExtentPx }
            : {}),
          ...(spanChanged ? strategy.spanPatch(preview.snappedSpan) : {}),
        });

        if (spanChanged && viewStore.isWidgetResizing()) {
          viewStore.updateWidgetResizePreview(
            strategy.previewColumns(preview.snappedSpan),
            strategy.previewRows(preview.snappedSpan),
          );
        }
      };

      const commitSpan = (
        axis: ResizeAxis,
        value: number,
        announce = false,
      ): void => {
        const widget = store.widget();
        if (!widget) {
          return;
        }

        const strategy = resizeAxisStrategies[axis];
        patchState(store, strategy.spanPatch(value));

        const nextColumns = strategy.previewColumns(value);
        const nextRows = strategy.previewRows(value);

        if (viewStore.isWidgetResizing()) {
          viewStore.commitWidgetResize(nextColumns, nextRows);
        } else {
          viewStore.applyWidgetResize(widget.id, nextColumns, nextRows);
        }

        if (announce) {
          patchState(store, {
            resizeAnnouncement: `${i18n.text(widget.label)} ${value} ${i18n.text(strategy.unit)}`,
          });
        }
      };

      const cancelSpan = (axis: ResizeAxis): void => {
        const widget = store.widget();
        if (!widget) {
          return;
        }

        viewStore.cancelWidgetResize();
        patchState(store, resizeAxisStrategies[axis].restorePatch(widget));
      };

      const setResizeActive = (axis: ResizeAxis, active: boolean): void => {
        if (!active) {
          const wasActive = store.activeAxis() !== null;

          if (viewStore.isWidgetResizing()) {
            viewStore.cancelWidgetResize();
          }

          patchState(store, {
            activeAxis: null,
            interactionStartSpan: null,
            interactionGridMetrics: null,
            previewExtentPx: null,
          });

          if (wasActive) {
            viewStore.setGridInteractionActive(false);
          }

          return;
        }

        if (axis === 'horizontal' && store.layoutMode() === 'mobile') {
          return;
        }

        const strategy = resizeAxisStrategies[axis];
        const frozenMetrics = store.gridMetrics();
        const interactionStartSpan = strategy.clampStartSpan(
          strategy.readSpan(),
          frozenMetrics,
        );
        const startSpanPatch = strategy.startSpanPatch(interactionStartSpan);

        patchState(store, {
          activeAxis: axis,
          interactionStartSpan,
          interactionGridMetrics: frozenMetrics,
          previewExtentPx: strategy.spanToExtent(
            interactionStartSpan,
            frozenMetrics,
          ),
          ...startSpanPatch,
        });

        const widget = store.widget();
        if (!widget) {
          return;
        }

        viewStore.beginWidgetResize(widget.id);
      };

      const spanValue = (axis: ResizeAxis): number =>
        resizeAxisStrategies[axis].readSpan();

      const spanMin = (axis: ResizeAxis): number =>
        resizeAxisStrategies[axis].readMin();

      const spanMax = (axis: ResizeAxis): number | undefined =>
        resizeAxisStrategies[axis].readMax();

      const spanStep = (axis: ResizeAxis): number =>
        resizeAxisStrategies[axis].readStep();

      const setDragging = (dragging: boolean): void => {
        patchState(store, { dragging });
      };

      const beginPointerMove = (
        event: PointerEvent,
        widgetElement: HTMLElement,
      ): void => {
        const widgetId = store.widgetId();

        if (widgetId === null) {
          return;
        }

        viewStore.beginWidgetPointerMove({
          event,

          widgetId,

          widgetElement,
        });
      };

      const beginKeyboardMove = (): void => {
        const widget = store.widget();

        const widgetId = store.widgetId();

        if (!widget || widgetId === null) {
          return;
        }

        viewStore.beginWidgetKeyboardMove({
          widgetId,

          widgetLabel: i18n.text(widget.label),
        });
      };

      const onHeaderPointerDown = (): void => {
        if (store.isKeyboardLifted()) {
          dragCoordinator.cancelKeyboardMove();
        }
      };

      const onHeaderKeyDown = (event: KeyboardEvent): void => {
        const lifted = store.isKeyboardLifted();

        switch (event.key) {
          case ' ':
          case 'Enter':
            event.preventDefault();
            event.stopPropagation();
            if (lifted) {
              dragCoordinator.dropKeyboardMove();
            } else {
              beginKeyboardMove();
            }
            return;
          case 'Escape':
            if (!lifted) {
              return;
            }
            event.preventDefault();
            event.stopPropagation();
            dragCoordinator.cancelKeyboardMove();
            return;
          case 'ArrowLeft':
          case 'ArrowRight':
          case 'ArrowUp':
          case 'ArrowDown':
            if (!lifted || !keyboardMoveDeltaForKey(event.key)) {
              return;
            }
            event.preventDefault();
            event.stopPropagation();
            dragCoordinator.nudgeKeyboardMove(event.key);
            return;
          default:
            return;
        }
      };

      return {
        initialize,
        applyContext,

        setReducedMotion,

        setHovered,

        setFocusWithin,

        setTouchSelected,

        openOptions,

        closeOptions,

        removeWidget,

        previewResize,

        commitSpan,

        cancelSpan,

        setResizeActive,

        spanValue,

        spanMin,

        spanMax,

        spanStep,

        setDragging,

        beginPointerMove,

        beginKeyboardMove,

        onHeaderPointerDown,

        onHeaderKeyDown,
      };
    },
  ),

  withHooks({
    onInit(store) {
      if (
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function'
      ) {
        const mediaQuery = window.matchMedia(
          '(prefers-reduced-motion: reduce)',
        );
        store.setReducedMotion(mediaQuery.matches);
        mediaQuery.addEventListener('change', (event) => {
          store.setReducedMotion(event.matches);
        });
      }
    },
  }),
);
