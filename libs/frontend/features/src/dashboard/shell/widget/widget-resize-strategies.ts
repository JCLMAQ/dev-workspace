import type { Widget } from '../../dashboard.model';
import type { DashboardGridMetrics, ResizeAxis } from '../../engine/grid/widget-resize.types';
import { displayColumnSpan, GRID_COLUMNS, spanToColumnExtent, spanToRowExtent } from '../../engine/grid/dashboard-grid.helper';
import type { WidgetLocalState } from './store/widget-slice';

type ResizeAxisStrategy = {
  readSpan: () => number;
  spanPatch: (value: number) => Partial<WidgetLocalState>;
  restorePatch: (widget: Widget) => Partial<WidgetLocalState>;
  unit: 'columns' | 'rows';
  readMin: () => number;
  readMax: () => number | undefined;
  readStep: () => number;
  spanToExtent: (span: number, metrics: DashboardGridMetrics) => number;
  previewColumns: (snappedSpan: number) => number;
  previewRows: (snappedSpan: number) => number;
  clampStartSpan: (span: number, metrics: DashboardGridMetrics) => number;
  startSpanPatch: (
    startSpan: number,
  ) => Partial<WidgetLocalState> | undefined;
};

export function createResizeStrategies(store: {
  previewColumns(): number;
  previewRows(): number;
  column(): number;
  minSize(): { columns: number; rows: number };
  gridMetrics(): DashboardGridMetrics;
}): Record<ResizeAxis, ResizeAxisStrategy> {
  return {
    horizontal: {
      readSpan: () => store.previewColumns(),
      spanPatch: (value) => ({ previewColumns: value }),
      restorePatch: (widget) => ({
        previewColumns: widget.columns ?? 1,
        previewExtentPx: null,
      }),
      unit: 'columns',
      readMin: () => store.minSize().columns,
      readMax: () => GRID_COLUMNS - store.column() + 1,
      readStep: () => store.gridMetrics().columnStep,
      spanToExtent: (span, metrics) =>
        spanToColumnExtent(span, metrics.columnStep),
      previewColumns: (snappedSpan) => snappedSpan,
      previewRows: () => store.previewRows(),
      clampStartSpan: (span, metrics) =>
        span > metrics.availableColumns
          ? displayColumnSpan(span, metrics.availableColumns)
          : span,
      startSpanPatch: (startSpan) =>
        startSpan !== store.previewColumns()
          ? { previewColumns: startSpan }
          : undefined,
    },
    vertical: {
      readSpan: () => store.previewRows(),
      spanPatch: (value) => ({ previewRows: value }),
      restorePatch: (widget) => ({
        previewRows: widget.rows ?? 1,
        previewExtentPx: null,
      }),
      unit: 'rows',
      readMin: () => store.minSize().rows,
      readMax: () => undefined,
      readStep: () => store.gridMetrics().rowTrackPx,
      spanToExtent: (span, metrics) =>
        spanToRowExtent(span, metrics.rowTrackPx),
      previewColumns: () => store.previewColumns(),
      previewRows: (snappedSpan) => snappedSpan,
      clampStartSpan: (span) => span,
      startSpanPatch: () => undefined,
    },
  };
}
