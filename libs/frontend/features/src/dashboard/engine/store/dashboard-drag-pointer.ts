import { patchState } from '@ngrx/signals';
import { DashboardLayoutItem } from '../../dashboard.model';
import {
  buildDragPreviewState,
  calculateDisplacements,
  type DragInteractionMode,
} from '../drag/dashboard-drag-preview';
import { DashboardDragSession, DragSessionCallbacks } from '../drag/dashboard-drag.session';
import { GRID_COLUMNS } from '../grid/dashboard-grid.helper';
import { resolveCatalogPlacementSize } from '../grid/dashboard-layout.helper';
import { previewDesktopMove } from '../placement/dashboard-placement.engine';
import {
  cellToPixelPosition,
  cloneLayoutItems,
  computeCandidateCellOrigin,
} from '../placement/dashboard-placement.helper';
import type { DragContext, DragStore, EndDrag } from './dashboard-drag-context';
import { pointerPreview } from './dashboard-drag-pointer-preview';
import type { DragSessionBindings } from './dashboard-drag-slice';

export function pointerSessions(
  store: DragStore,
  session: DragContext,
  callbacks: { cancelDrag: EndDrag; commitDrag(): void },
) {
  const { cancelDrag, commitDrag } = callbacks;
  const { updatePreview, updateMobileReorderPreview, updateMobileAddPreview } = pointerPreview(
    store,
    session,
  );
  const beginDesktopSession = (
    event: PointerEvent,
    mode: DragInteractionMode,
    widgetId: number,
    grabOffsetX: number,
    grabOffsetY: number,
    containerElement: HTMLElement,
    bindings: DragSessionBindings,
  ): void => {
    if (store.active()) {
      cancelDrag();
    }

    const { currentItems: snapshotItems, mobileOrder, metrics, onCommit, onCleanup } = bindings;

    const widget = snapshotItems.find(item => item.widgetId === widgetId);
    if (!widget) {
      return;
    }

    const containerRect = containerElement.getBoundingClientRect();

    session.mode = mode;
    session.layoutMode = 'desktop';
    session.widgetId = widgetId;
    session.widgetColumns = widget.columns;
    session.widgetRows = widget.rows;
    session.metrics = metrics;
    session.mobileOrder = [...mobileOrder];
    session.grabOffsetX = grabOffsetX;
    session.grabOffsetY = grabOffsetY;
    session.commitCallback = onCommit;
    session.cleanupCallback = onCleanup;

    const callbacks: DragSessionCallbacks = {
      onMove: updatePreview,
      onCommit: commitDrag,
      onCancel: cancelDrag,
      onEscape: cancelDrag,
      onEnd: cancelDrag,
      isActive: () => store.active(),
    };

    session.currentSession = new DashboardDragSession({
      grabOffsetX,
      grabOffsetY,
      containerRect,
      callbacks,
    });

    const initialPointerX = event.clientX - containerRect.left;
    const initialPointerY = event.clientY - containerRect.top;

    const origin =
      mode === 'move'
        ? { column: widget.column, row: widget.row }
        : computeCandidateCellOrigin(
            initialPointerX,
            initialPointerY,
            grabOffsetX,
            grabOffsetY,
            session.widgetColumns,
            session.widgetRows,
            metrics,
          );

    const previewResult = previewDesktopMove(snapshotItems, widgetId, origin.column, origin.row);

    const ghostPos = cellToPixelPosition(origin, metrics);
    const ghostWidthPx = session.widgetColumns * metrics.columnStep - 16;
    const ghostHeightPx = session.widgetRows * metrics.rowTrackPx - 16;

    const displacedWidgets = calculateDisplacements(
      snapshotItems,
      previewResult.items,
      widgetId,
      metrics.rowTrackPx,
    );

    patchState(store, {
      active: true,
      mode,
      layoutMode: 'desktop',
      inputKind: 'pointer',
      keyboardPhase: 'idle',
      snapshotItems,
      preview: buildDragPreviewState(
        widgetId,
        ghostPos.x,
        ghostPos.y,
        ghostWidthPx,
        ghostHeightPx,
        origin.column,
        origin.row,
        previewResult.valid,
        widget,
        mode,
        'desktop',
        'pointer',
        metrics,
        initialPointerX,
        initialPointerY,
        grabOffsetX,
        grabOffsetY,
        null,
      ),
      previewItems: previewResult.items,
      previewMobileOrder: null,
      displacedWidgets,
      announcement: '',
    });

    session.currentSession.start(event);
  };

  const beginMobileReorderSession = (
    event: PointerEvent,
    widgetId: number,
    grabOffsetX: number,
    grabOffsetY: number,
    containerElement: HTMLElement,
    bindings: DragSessionBindings,
  ): void => {
    if (store.active()) {
      cancelDrag();
    }

    const { currentItems: snapshotItems, mobileOrder, metrics, onCommit, onCleanup } = bindings;

    const widget = snapshotItems.find(item => item.widgetId === widgetId);
    if (!widget || !mobileOrder.includes(widgetId)) {
      return;
    }

    const containerRect = containerElement.getBoundingClientRect();

    session.mode = 'move';
    session.layoutMode = 'mobile';
    session.widgetId = widgetId;
    session.widgetColumns = GRID_COLUMNS;
    session.widgetRows = widget.rows;
    session.metrics = metrics;
    session.mobileOrder = [...mobileOrder];
    session.grabOffsetX = grabOffsetX;
    session.grabOffsetY = grabOffsetY;
    session.commitCallback = onCommit;
    session.cleanupCallback = onCleanup;

    const callbacks: DragSessionCallbacks = {
      onMove: updatePreview,
      onCommit: commitDrag,
      onCancel: cancelDrag,
      onEscape: cancelDrag,
      onEnd: cancelDrag,
      isActive: () => store.active(),
    };

    session.currentSession = new DashboardDragSession({
      grabOffsetX,
      grabOffsetY,
      containerRect,
      callbacks,
    });

    patchState(store, {
      active: true,
      mode: 'move',
      layoutMode: 'mobile',
      inputKind: 'pointer',
      keyboardPhase: 'idle',
      snapshotItems: cloneLayoutItems(snapshotItems),
      previewItems: cloneLayoutItems(snapshotItems),
      previewMobileOrder: [...mobileOrder],
      preview: null,
      displacedWidgets: [],
      announcement: '',
    });

    const initialPointerY = event.clientY - containerRect.top;
    updateMobileReorderPreview(initialPointerY);
    session.currentSession.start(event);
  };

  const beginMobileAddSession = (
    event: PointerEvent,
    widgetId: number,
    containerElement: HTMLElement,
    bindings: DragSessionBindings,
  ): void => {
    if (store.active()) {
      cancelDrag();
    }

    const { currentItems, mobileOrder, metrics, onCommit, onCleanup } = bindings;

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
    const containerRect = containerElement.getBoundingClientRect();
    const ghostWidthPx = GRID_COLUMNS * metrics.columnStep - 16;
    const ghostHeightPx = size.rows * metrics.rowTrackPx - 16;
    const grabOffsetX = ghostWidthPx / 2;
    const grabOffsetY = ghostHeightPx / 2;

    session.mode = 'add';
    session.layoutMode = 'mobile';
    session.widgetId = widgetId;
    session.widgetColumns = GRID_COLUMNS;
    session.widgetRows = size.rows;
    session.metrics = metrics;
    session.mobileOrder = [...mobileOrder];
    session.grabOffsetX = grabOffsetX;
    session.grabOffsetY = grabOffsetY;
    session.commitCallback = onCommit;
    session.cleanupCallback = onCleanup;

    const callbacks: DragSessionCallbacks = {
      onMove: updatePreview,
      onCommit: commitDrag,
      onCancel: cancelDrag,
      onEscape: cancelDrag,
      onEnd: cancelDrag,
      isActive: () => store.active(),
    };

    session.currentSession = new DashboardDragSession({
      grabOffsetX,
      grabOffsetY,
      containerRect,
      callbacks,
    });

    patchState(store, {
      active: true,
      mode: 'add',
      layoutMode: 'mobile',
      inputKind: 'pointer',
      keyboardPhase: 'idle',
      snapshotItems,
      previewItems: snapshotItems,
      previewMobileOrder: [widgetId, ...mobileOrder],
      preview: null,
      displacedWidgets: [],
      announcement: '',
    });

    const initialPointerY = event.clientY - containerRect.top;
    updateMobileAddPreview(initialPointerY);
    session.currentSession.start(event);
  };

  return { beginDesktopSession, beginMobileReorderSession, beginMobileAddSession };
}
