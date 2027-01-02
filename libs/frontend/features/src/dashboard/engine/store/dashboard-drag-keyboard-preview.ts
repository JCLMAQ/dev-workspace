import { patchState } from '@ngrx/signals';
import { DashboardLayoutItem } from '../../dashboard.model';
import {
  buildDragPreviewState,
  buildRowsById,
  calculateDisplacements,
  mobileStartTopForWidget,
} from '../drag/dashboard-drag-preview';
import { GRID_COLUMNS } from '../grid/dashboard-grid.helper';
import { DashboardGridMetrics } from '../grid/widget-resize.types';
import {
  calculateMobileReorderDisplacements,
  computeMobileStackTops,
  previewDesktopMove,
  reorderMobileOrder,
} from '../placement/dashboard-placement.engine';
import { cellToPixelPosition } from '../placement/dashboard-placement.helper';
import type { DragContext, DragStore } from './dashboard-drag-context';

export function keyboardPreview(store: DragStore, session: DragContext) {
  const i18n = store._i18n;
  const publishDesktopKeyboardPreview = (
    snapshotItems: DashboardLayoutItem[],
    widgetId: number,
    column: number,
    row: number,
    metrics: DashboardGridMetrics,
    announceMove: boolean,
  ): void => {
    const previewResult = previewDesktopMove(snapshotItems, widgetId, column, row);
    const ghostPos = cellToPixelPosition({ column, row }, metrics);
    const ghostWidthPx = session.widgetColumns * metrics.columnStep - 16;
    const ghostHeightPx = session.widgetRows * metrics.rowTrackPx - 16;
    const displacedWidgets = calculateDisplacements(
      snapshotItems,
      previewResult.items,
      widgetId,
      metrics.rowTrackPx,
    );

    const announcement = announceMove
      ? i18n.text('widgetPosition', { label: session.widgetLabel, row, column })
      : i18n.text('widgetPosition', { label: session.widgetLabel, row, column }) +
        ' ' +
        i18n.text('widgetKeys');

    patchState(store, {
      preview: buildDragPreviewState(
        widgetId,
        ghostPos.x,
        ghostPos.y,
        ghostWidthPx,
        ghostHeightPx,
        column,
        row,
        previewResult.valid,
        snapshotItems.find(item => item.widgetId === widgetId),
        'move',
        'desktop',
        'keyboard',
        metrics,
        0,
        0,
        0,
        0,
        null,
      ),
      previewItems: previewResult.items,
      displacedWidgets,
      announcement,
    });
  };

  const publishMobileKeyboardPreview = (
    snapshotItems: DashboardLayoutItem[],
    widgetId: number,
    targetIndex: number,
    announceMove: boolean,
  ): void => {
    if (!session.metrics) {
      return;
    }

    const reorder = reorderMobileOrder(session.mobileOrder, widgetId, targetIndex);
    const rowsById = buildRowsById(snapshotItems);
    const tops = computeMobileStackTops(reorder.mobileOrder, rowsById, session.metrics.rowTrackPx);
    const ghostY = tops.get(widgetId) ?? 0;
    const ghostWidthPx = GRID_COLUMNS * session.metrics.columnStep - 16;
    const ghostHeightPx = session.widgetRows * session.metrics.rowTrackPx - 16;
    const displacedWidgets = reorder.valid
      ? calculateMobileReorderDisplacements(
          session.mobileOrder,
          reorder.mobileOrder,
          rowsById,
          session.metrics.rowTrackPx,
          widgetId,
        )
      : [];

    const position = reorder.targetIndex + 1;
    const total = reorder.mobileOrder.length;
    const announcement = announceMove
      ? i18n.text('widgetIndex', { label: session.widgetLabel, position, total })
      : i18n.text('widgetIndex', { label: session.widgetLabel, position, total }) +
        ' ' +
        i18n.text('widgetKeys');

    const mobileStartTop = mobileStartTopForWidget(
      widgetId,
      snapshotItems,
      session.mobileOrder,
      session.metrics.rowTrackPx,
    );

    patchState(store, {
      preview: buildDragPreviewState(
        widgetId,
        0,
        ghostY,
        ghostWidthPx,
        ghostHeightPx,
        1,
        position,
        reorder.valid,
        snapshotItems.find(item => item.widgetId === widgetId),
        'move',
        'mobile',
        'keyboard',
        session.metrics,
        0,
        0,
        0,
        0,
        mobileStartTop,
      ),
      previewMobileOrder: reorder.mobileOrder,
      previewItems: snapshotItems,
      displacedWidgets: displacedWidgets.map(entry => ({
        ...entry,
        offsetX: 0,
      })),
      announcement,
    });
  };

  return { publishDesktopKeyboardPreview, publishMobileKeyboardPreview };
}
