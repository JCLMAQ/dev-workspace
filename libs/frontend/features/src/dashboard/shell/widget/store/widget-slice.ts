import type { Widget } from '../../../dashboard.model';
import { calculateGridMetrics } from '../../../engine/grid/dashboard-grid.helper';
import type {
  DashboardGridMetrics,
  LayoutMode,
  ResizeAxis,
} from '../../../engine/grid/widget-resize.types';

export type WidgetLocalState = {
  widgetId: number | null;
  widget: Widget | null;
  gridMetrics: DashboardGridMetrics;
  layoutMode: LayoutMode;
  row: number;
  column: number;
  showOptions: boolean;
  hovered: boolean;
  focusWithin: boolean;
  touchSelected: boolean;
  activeAxis: ResizeAxis | null;
  interactionStartSpan: number | null;
  interactionGridMetrics: DashboardGridMetrics | null;
  previewExtentPx: number | null;
  resizeAnnouncement: string;
  previewRows: number;
  previewColumns: number;
  dragging: boolean;
  reducedMotion: boolean;
};

export const initialState: WidgetLocalState = {
  widgetId: null,
  widget: null,
  gridMetrics: calculateGridMetrics(0),
  layoutMode: 'desktop',
  row: 1,
  column: 1,
  showOptions: false,
  hovered: false,
  focusWithin: false,
  touchSelected: false,
  activeAxis: null,
  interactionStartSpan: null,
  interactionGridMetrics: null,
  previewExtentPx: null,
  resizeAnnouncement: '',
  previewRows: 1,
  previewColumns: 1,
  dragging: false,
  reducedMotion: false,
};

export function resolvePlacement(
  widgetId: number,
  layoutMode: LayoutMode,
  layoutItems: {
    widgetId: number;
    row: number;
    column: number;
    rows: number;
  }[],
  mobileWidgets: { widget: Widget; rows: number }[],
  fallbackRows: number,
): { row: number; column: number; rows: number } {
  if (layoutMode === 'mobile') {
    const entry = mobileWidgets.find(item => item.widget.id === widgetId);
    return { row: 1, column: 1, rows: entry?.rows ?? fallbackRows };
  }

  const item = layoutItems.find(entry => entry.widgetId === widgetId);
  return {
    row: item?.row ?? 1,
    column: item?.column ?? 1,
    rows: item?.rows ?? fallbackRows,
  };
}
