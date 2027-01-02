import type { DashboardLayoutItem } from '../../dashboard.model';
import type { DashboardGridMetrics, LayoutMode } from '../grid/widget-resize.types';
import { cellToPixelPosition } from '../placement/dashboard-placement.helper';
import { computeMobileStackTops, type PlacementItem } from '../placement/dashboard-placement.engine';
import type { InteractionInputKind } from './dashboard-keyboard.helper';

export type DragInteractionMode = 'move' | 'add' | 'resize';

export type DragPreviewState = {
  widgetId: number;
  ghostX: number;
  ghostY: number;
  ghostWidthPx: number;
  ghostHeightPx: number;
  candidateColumn: number;
  candidateRow: number;
  valid: boolean;
  activeOffsetX: number;
  activeOffsetY: number;
};

export function mobileStartTopForWidget(
  widgetId: number,
  snapshotItems: DashboardLayoutItem[],
  mobileOrder: number[],
  rowTrackPx: number,
): number {
  const rowsById = buildRowsById(snapshotItems);
  const tops = computeMobileStackTops(mobileOrder, rowsById, rowTrackPx);
  return tops.get(widgetId) ?? 0;
}

function computeActiveWidgetOffset(
  layoutMode: LayoutMode,
  mode: DragInteractionMode,
  inputKind: InteractionInputKind,
  startItem: DashboardLayoutItem | undefined,
  pointerX: number,
  pointerY: number,
  grabOffsetX: number,
  grabOffsetY: number,
  ghostX: number,
  ghostY: number,
  metrics: DashboardGridMetrics,
  mobileStartTop: number | null,
): { activeOffsetX: number; activeOffsetY: number } {
  if (mode === 'add' || !startItem) {
    return { activeOffsetX: 0, activeOffsetY: 0 };
  }

  const mobileStart = mobileStartTop ?? 0;

  if (inputKind === 'keyboard') {
    switch (layoutMode) {
      case 'mobile':
        return {
          activeOffsetX: 0,
          activeOffsetY: ghostY - mobileStart,
        };
      case 'desktop': {
        const startPos = cellToPixelPosition(
          { column: startItem.column, row: startItem.row },
          metrics,
        );
        return {
          activeOffsetX: ghostX - startPos.x,
          activeOffsetY: ghostY - startPos.y,
        };
      }
      default: {
        const _exhaustive: never = layoutMode;
        return _exhaustive;
      }
    }
  }

  switch (layoutMode) {
    case 'mobile':
      return {
        activeOffsetX: 0,
        activeOffsetY: pointerY - grabOffsetY - mobileStart,
      };
    case 'desktop': {
      const startPos = cellToPixelPosition(
        { column: startItem.column, row: startItem.row },
        metrics,
      );
      return {
        activeOffsetX: pointerX - grabOffsetX - startPos.x,
        activeOffsetY: pointerY - grabOffsetY - startPos.y,
      };
    }
    default: {
      const _exhaustive: never = layoutMode;
      return _exhaustive;
    }
  }
}

export function buildDragPreviewState(
  widgetId: number,
  ghostX: number,
  ghostY: number,
  ghostWidthPx: number,
  ghostHeightPx: number,
  candidateColumn: number,
  candidateRow: number,
  valid: boolean,
  startItem: DashboardLayoutItem | undefined,
  mode: DragInteractionMode,
  layoutMode: LayoutMode,
  inputKind: InteractionInputKind,
  metrics: DashboardGridMetrics,
  pointerX: number,
  pointerY: number,
  grabOffsetX: number,
  grabOffsetY: number,
  mobileStartTop: number | null,
): DragPreviewState {
  const { activeOffsetX, activeOffsetY } = computeActiveWidgetOffset(
    layoutMode,
    mode,
    inputKind,
    startItem,
    pointerX,
    pointerY,
    grabOffsetX,
    grabOffsetY,
    ghostX,
    ghostY,
    metrics,
    mobileStartTop,
  );

  return {
    widgetId,
    ghostX,
    ghostY,
    ghostWidthPx,
    ghostHeightPx,
    candidateColumn,
    candidateRow,
    valid,
    activeOffsetX,
    activeOffsetY,
  };
}

export function buildMobileOrderForCommit(
  mode: DragInteractionMode,
  widgetId: number,
  existingMobileOrder: number[],
): number[] {
  switch (mode) {
    case 'add':
      return [widgetId, ...existingMobileOrder.filter((id) => id !== widgetId)];
    case 'move':
    case 'resize':
      return [...existingMobileOrder];
    default: {
      const _exhaustive: never = mode;
      return _exhaustive;
    }
  }
}

export function buildRowsById(items: DashboardLayoutItem[]): Map<number, number> {
  return new Map(items.map((item) => [item.widgetId, item.rows]));
}

export type DisplacedWidget = {
  widgetId: number;
  offsetX: number;
  offsetY: number;
};

export const calculateDisplacements = (
  snapshotItems: DashboardLayoutItem[],
  previewItems: PlacementItem[],
  activeWidgetId: number,
  rowTrackPx: number,
): DisplacedWidget[] => {
  const startMap = new Map(
    snapshotItems.map((item) => [item.widgetId, item]),
  );

  const displaced: DisplacedWidget[] = [];

  for (const preview of previewItems) {
    if (preview.widgetId === activeWidgetId) {
      continue;
    }

    const start = startMap.get(preview.widgetId);
    if (!start) {
      continue;
    }

    const rowDelta = preview.row - start.row;
    if (rowDelta !== 0) {
      displaced.push({
        widgetId: preview.widgetId,
        offsetX: 0,
        offsetY: rowDelta * rowTrackPx,
      });
    }
  }

  return displaced;
};
