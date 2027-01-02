import { patchState } from '@ngrx/signals';
import {
  buildDragPreviewState,
  buildRowsById,
  calculateDisplacements,
  mobileStartTopForWidget,
} from '../drag/dashboard-drag-preview';
import { GRID_COLUMNS } from '../grid/dashboard-grid.helper';
import {
  calculateMobileReorderDisplacements,
  computeMobileReorderTargetIndex,
  computeMobileStackTops,
  previewDesktopMove,
  reorderMobileOrder,
} from '../placement/dashboard-placement.engine';
import {
  cellToPixelPosition,
  computeCandidateCellOrigin,
} from '../placement/dashboard-placement.helper';
import type { DragContext, DragStore } from './dashboard-drag-context';

export function pointerPreview(store: DragStore, session: DragContext) {
  const updateDesktopMovePreview = (pointerX: number, pointerY: number): void => {
    if (!session.currentSession || !session.metrics || session.widgetId === null) {
      return;
    }

    const snapshot = store.snapshotItems();
    if (!snapshot) {
      return;
    }

    const origin = computeCandidateCellOrigin(
      pointerX,
      pointerY,
      session.currentSession.grabOffsetX,
      session.currentSession.grabOffsetY,
      session.widgetColumns,
      session.widgetRows,
      session.metrics,
    );

    const previewResult = previewDesktopMove(snapshot, session.widgetId, origin.column, origin.row);

    const ghostPos = cellToPixelPosition(origin, session.metrics);
    const ghostWidthPx = session.widgetColumns * session.metrics.columnStep - 16;
    const ghostHeightPx = session.widgetRows * session.metrics.rowTrackPx - 16;

    const startItem = snapshot.find(item => item.widgetId === session.widgetId);

    const displacedWidgets = calculateDisplacements(
      snapshot,
      previewResult.items,
      session.widgetId,
      session.metrics.rowTrackPx,
    );

    patchState(store, {
      preview: buildDragPreviewState(
        session.widgetId,
        ghostPos.x,
        ghostPos.y,
        ghostWidthPx,
        ghostHeightPx,
        origin.column,
        origin.row,
        previewResult.valid,
        startItem,
        session.mode ?? 'move',
        'desktop',
        'pointer',
        session.metrics,
        pointerX,
        pointerY,
        session.currentSession.grabOffsetX,
        session.currentSession.grabOffsetY,
        null,
      ),
      previewItems: previewResult.items,
      displacedWidgets,
    });
  };

  const updateMobileReorderPreview = (pointerY: number): void => {
    if (!session.metrics || session.widgetId === null) {
      return;
    }

    const snapshot = store.snapshotItems();
    if (!snapshot) {
      return;
    }

    const rowsById = buildRowsById(snapshot);
    const targetIndex = computeMobileReorderTargetIndex(
      pointerY,
      session.grabOffsetY,
      session.widgetId,
      session.widgetRows,
      session.mobileOrder,
      rowsById,
      session.metrics.rowTrackPx,
    );

    const reorder = reorderMobileOrder(session.mobileOrder, session.widgetId, targetIndex);

    const tops = computeMobileStackTops(reorder.mobileOrder, rowsById, session.metrics.rowTrackPx);
    const ghostY = tops.get(session.widgetId) ?? 0;
    const ghostWidthPx = GRID_COLUMNS * session.metrics.columnStep - 16;
    const ghostHeightPx = session.widgetRows * session.metrics.rowTrackPx - 16;

    const startItem = snapshot.find(item => item.widgetId === session.widgetId);
    const mobileStartTop = mobileStartTopForWidget(
      session.widgetId,
      snapshot,
      session.mobileOrder,
      session.metrics.rowTrackPx,
    );

    const displacedWidgets = reorder.valid
      ? calculateMobileReorderDisplacements(
          session.mobileOrder,
          reorder.mobileOrder,
          rowsById,
          session.metrics.rowTrackPx,
          session.widgetId,
        ).map(entry => ({ ...entry, offsetX: 0 }))
      : [];

    patchState(store, {
      preview: buildDragPreviewState(
        session.widgetId,
        0,
        ghostY,
        ghostWidthPx,
        ghostHeightPx,
        1,
        targetIndex + 1,
        reorder.valid,
        startItem,
        'move',
        'mobile',
        'pointer',
        session.metrics,
        0,
        pointerY,
        session.grabOffsetX,
        session.grabOffsetY,
        mobileStartTop,
      ),
      previewMobileOrder: reorder.mobileOrder,
      previewItems: snapshot,
      displacedWidgets,
    });
  };

  const updateMobileAddPreview = (pointerY: number): void => {
    if (!session.metrics || session.widgetId === null) {
      return;
    }

    const ghostWidthPx = GRID_COLUMNS * session.metrics.columnStep - 16;
    const ghostHeightPx = session.widgetRows * session.metrics.rowTrackPx - 16;
    const ghostY = Math.max(0, pointerY - session.grabOffsetY);

    patchState(store, {
      preview: buildDragPreviewState(
        session.widgetId,
        0,
        ghostY,
        ghostWidthPx,
        ghostHeightPx,
        1,
        1,
        true,
        undefined,
        'add',
        'mobile',
        'pointer',
        session.metrics,
        0,
        pointerY,
        session.grabOffsetX,
        session.grabOffsetY,
        null,
      ),
      previewMobileOrder: [
        session.widgetId,
        ...session.mobileOrder.filter(id => id !== session.widgetId),
      ],
      displacedWidgets: [],
    });
  };

  const updatePreview = (pointerX: number, pointerY: number): void => {
    switch (session.layoutMode) {
      case 'mobile':
        if (session.mode === 'add') {
          updateMobileAddPreview(pointerY);
        } else {
          updateMobileReorderPreview(pointerY);
        }
        return;
      case 'desktop':
        updateDesktopMovePreview(pointerX, pointerY);
        return;
      case null:
        return;
      default: {
        const _exhaustive: never = session.layoutMode;
        return _exhaustive;
      }
    }
  };

  return { updatePreview, updateMobileReorderPreview, updateMobileAddPreview };
}
