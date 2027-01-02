import { Signal } from '@angular/core';
import { patchState, signalStoreFeature, type, withMethods } from '@ngrx/signals';
import { I18n } from '@workspace/frontend-ui/i18n';
import { DashboardLayoutItem } from '../../dashboard.model';
import { resolveCatalogPlacementSize } from '../grid/dashboard-layout.helper';
import { LayoutMode } from '../grid/widget-resize.types';
import { cellToPixelPosition, cloneLayoutItems } from '../placement/dashboard-placement.helper';
import { pointerCommit } from './dashboard-drag-commit';
import { DragContext } from './dashboard-drag-context';
import { keyboardCommands } from './dashboard-drag-keyboard';
import { pointerSessions } from './dashboard-drag-pointer';
import { resizeCommands } from './dashboard-drag-resize';
import { initialState } from './dashboard-drag-slice';
import type {
  DragCoordinatorState,
  DragHostCallbacks,
  DragSessionBindings,
} from './dashboard-drag-slice';

export const withDashboardDragMethods = signalStoreFeature(
  {
    state: type<DragCoordinatorState>(),
    props: type<{
      _i18n: I18n;
      dragging: Signal<boolean>;
      keyboardLifted: Signal<boolean>;
    }>(),
  },
  withMethods(store => {
    const session = new DragContext();
    const detachDocumentKeys = (): void => {
      if (session.documentKeyHandler) {
        document.removeEventListener('keydown', session.documentKeyHandler);
        session.documentKeyHandler = null;
      }
    };

    const cleanup = (announcement = ''): void => {
      if (session.currentSession) {
        session.currentSession.dispose(false);
        session.currentSession = null;
      }

      detachDocumentKeys();

      session.mode = null;
      session.layoutMode = null;
      session.widgetId = null;
      session.widgetLabel = '';
      session.widgetColumns = 0;
      session.widgetRows = 0;
      session.metrics = null;
      session.mobileOrder = [];
      session.grabOffsetX = 0;
      session.grabOffsetY = 0;

      patchState(store, { ...initialState, announcement });

      const finish = session.cleanupCallback;
      session.cleanupCallback = null;
      session.commitCallback = null;
      finish?.();
    };

    const { commitDrag } = pointerCommit(store, session, cleanup);
    const { beginDesktopSession, beginMobileReorderSession, beginMobileAddSession } =
      pointerSessions(store, session, { cancelDrag: cleanup, commitDrag });
    const { beginResize, updateResizePreview, commitResize, cancelResize, applyResize } =
      resizeCommands(store, session, cleanup);
    const { beginKeyboardMove, nudgeKeyboardMove, dropKeyboardMove, cancelKeyboardMove } =
      keyboardCommands(store, session, cleanup);
    const startDrag = (
      event: PointerEvent,
      widgetId: number,
      widgetElement: HTMLElement,
      containerElement: HTMLElement,
      bindings: DragSessionBindings,
    ): void => {
      const { currentItems, mobileOrder, metrics, onCommit, onCleanup } = bindings;

      const widget = currentItems.find(item => item.widgetId === widgetId);
      if (!widget) {
        return;
      }

      const containerRect = containerElement.getBoundingClientRect();
      const pointerX = event.clientX - containerRect.left;
      const pointerY = event.clientY - containerRect.top;

      switch (metrics.layoutMode) {
        case 'mobile': {
          const widgetRect = widgetElement.getBoundingClientRect();
          const grabOffsetX = event.clientX - widgetRect.left;
          const grabOffsetY = event.clientY - widgetRect.top;
          beginMobileReorderSession(event, widgetId, grabOffsetX, grabOffsetY, containerElement, {
            currentItems: cloneLayoutItems(currentItems),
            mobileOrder,
            metrics,
            onCommit,
            onCleanup,
          });
          return;
        }
        case 'desktop': {
          const startPos = cellToPixelPosition({ column: widget.column, row: widget.row }, metrics);
          const grabOffsetX = pointerX - startPos.x;
          const grabOffsetY = pointerY - startPos.y;
          beginDesktopSession(event, 'move', widgetId, grabOffsetX, grabOffsetY, containerElement, {
            currentItems: cloneLayoutItems(currentItems),
            mobileOrder,
            metrics,
            onCommit,
            onCleanup,
          });
          return;
        }
        default: {
          const _exhaustive: never = metrics.layoutMode;
          return _exhaustive;
        }
      }
    };

    const startAdd = (
      event: PointerEvent,
      widgetId: number,
      containerElement: HTMLElement,
      bindings: DragSessionBindings,
    ): void => {
      const { currentItems, mobileOrder, metrics, onCommit, onCleanup } = bindings;

      switch (metrics.layoutMode) {
        case 'mobile':
          beginMobileAddSession(event, widgetId, containerElement, bindings);
          return;
        case 'desktop': {
          if (currentItems.some(item => item.widgetId === widgetId)) {
            return;
          }

          const size = resolveCatalogPlacementSize(widgetId);
          if (!size) {
            return;
          }

          const transientItem: DashboardLayoutItem = {
            widgetId,
            column: 1,
            row: 1,
            columns: size.columns,
            rows: size.rows,
          };

          const snapshotItems = cloneLayoutItems([...currentItems, transientItem]);

          const ghostWidthPx = size.columns * metrics.columnStep - 16;
          const ghostHeightPx = size.rows * metrics.rowTrackPx - 16;
          const grabOffsetX = ghostWidthPx / 2;
          const grabOffsetY = ghostHeightPx / 2;

          beginDesktopSession(event, 'add', widgetId, grabOffsetX, grabOffsetY, containerElement, {
            currentItems: snapshotItems,
            mobileOrder,
            metrics,
            onCommit,
            onCleanup,
          });
          return;
        }
        default: {
          const _exhaustive: never = metrics.layoutMode;
          return _exhaustive;
        }
      }
    };

    const forceCancel = (): void => {
      cleanup();
    };

    /**
     * Cancels any active interaction when the container crosses the
     * desktop/mobile breakpoint.
     */
    const onLayoutModeChange = (nextMode: LayoutMode): void => {
      if (!store.active()) {
        return;
      }

      if (session.layoutMode !== null && session.layoutMode !== nextMode) {
        cleanup();
      }
    };

    const beginWidgetPointerMove = (params: {
      event: PointerEvent;
      widgetId: number;
      widgetElement: HTMLElement;
      containerElement: HTMLElement;
      bindings: DragSessionBindings;
      callbacks: DragHostCallbacks;
    }): void => {
      params.callbacks.onSessionStart();

      const bindings: DragSessionBindings = {
        ...params.bindings,
        onCommit: params.callbacks.onCommit,
        onCleanup: params.callbacks.onSessionEnd,
      };

      startDrag(
        params.event,
        params.widgetId,
        params.widgetElement,
        params.containerElement,
        bindings,
      );

      if (!store.dragging()) {
        params.callbacks.onSessionEnd();
      }
    };

    const beginWidgetPointerAdd = (params: {
      event: PointerEvent;
      widgetId: number;
      containerElement: HTMLElement;
      bindings: DragSessionBindings;
      callbacks: DragHostCallbacks;
    }): void => {
      params.callbacks.onSessionStart();

      const bindings: DragSessionBindings = {
        ...params.bindings,
        onCommit: params.callbacks.onCommit,
        onCleanup: params.callbacks.onSessionEnd,
      };

      startAdd(params.event, params.widgetId, params.containerElement, bindings);

      if (!store.dragging()) {
        params.callbacks.onSessionEnd();
      }
    };

    const beginWidgetKeyboardMove = (params: {
      widgetId: number;
      widgetLabel: string;
      bindings: DragSessionBindings;
      callbacks: DragHostCallbacks;
    }): void => {
      params.callbacks.onSessionStart();

      const bindings: DragSessionBindings = {
        ...params.bindings,
        onCommit: params.callbacks.onCommit,
        onCleanup: params.callbacks.onSessionEnd,
      };

      const started = beginKeyboardMove(params.widgetId, params.widgetLabel, bindings);

      if (!started) {
        params.callbacks.onSessionEnd();
      }
    };

    return {
      startDrag,
      startAdd,
      forceCancel,
      onLayoutModeChange,
      beginResize,
      updateResizePreview,
      commitResize,
      cancelResize,
      applyResize,
      beginKeyboardMove,
      beginWidgetPointerMove,
      beginWidgetPointerAdd,
      beginWidgetKeyboardMove,
      nudgeKeyboardMove,
      dropKeyboardMove,
      cancelKeyboardMove,
    };
  }),
);
