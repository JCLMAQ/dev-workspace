import { patchState } from '@ngrx/signals';
import {
  DASHBOARD_LAYOUT_VERSION,
  DashboardLayoutDocument,
  DashboardLayoutItem,
} from '../../dashboard.model';
import { buildMobileOrderForCommit, calculateDisplacements } from '../drag/dashboard-drag-preview';
import { getWidgetMinimumSize } from '../grid/dashboard-grid.helper';
import { DashboardGridMetrics } from '../grid/widget-resize.types';
import { commitDesktopResize, previewDesktopResize } from '../placement/dashboard-placement.engine';
import { cloneLayoutItems } from '../placement/dashboard-placement.helper';
import type { DragContext, DragStore, EndDrag } from './dashboard-drag-context';

export function resizeCommands(store: DragStore, session: DragContext, cleanup: EndDrag) {
  const cancelDrag = cleanup;
  const beginResize = (
    widgetId: number,
    currentItems: DashboardLayoutItem[],
    mobileOrder: number[],
    metrics: DashboardGridMetrics,
    onCommit: (document: DashboardLayoutDocument) => void,
    onCleanup: () => void,
  ): void => {
    if (store.active()) {
      cancelDrag();
    }

    const widget = currentItems.find(item => item.widgetId === widgetId);
    if (!widget) {
      return;
    }

    session.mode = 'resize';
    session.layoutMode = metrics.layoutMode;
    session.widgetId = widgetId;
    session.widgetColumns = widget.columns;
    session.widgetRows = widget.rows;
    session.metrics = metrics;
    session.mobileOrder = [...mobileOrder];
    session.commitCallback = onCommit;
    session.cleanupCallback = onCleanup;

    patchState(store, {
      active: true,
      mode: 'resize',
      layoutMode: metrics.layoutMode,
      inputKind: 'pointer',
      keyboardPhase: 'idle',
      snapshotItems: cloneLayoutItems(currentItems),
      preview: null,
      previewItems: cloneLayoutItems(currentItems),
      previewMobileOrder: null,
      displacedWidgets: [],
      announcement: '',
    });
  };

  const updateResizePreview = (candidateColumns: number, candidateRows: number): void => {
    if (
      !store.active() ||
      session.mode !== 'resize' ||
      session.widgetId === null ||
      !session.metrics
    ) {
      return;
    }

    const snapshot = store.snapshotItems();
    if (!snapshot) {
      return;
    }

    session.widgetColumns = candidateColumns;
    session.widgetRows = candidateRows;

    const minimum = getWidgetMinimumSize();
    const previewResult = previewDesktopResize(
      snapshot,
      session.widgetId,
      candidateColumns,
      candidateRows,
      minimum,
    );

    const displacedWidgets =
      previewResult.valid && session.layoutMode === 'desktop'
        ? calculateDisplacements(
            snapshot,
            previewResult.items,
            session.widgetId,
            session.metrics.rowTrackPx,
          )
        : [];

    patchState(store, {
      previewItems: previewResult.items,
      displacedWidgets,
    });
  };

  const commitResize = (candidateColumns: number, candidateRows: number): boolean => {
    const snapshot = store.snapshotItems();
    const mode = session.mode;
    const widgetId = session.widgetId;

    if (!store.active() || mode !== 'resize' || widgetId === null || !snapshot) {
      return false;
    }

    const minimum = getWidgetMinimumSize();
    const committedItems = commitDesktopResize(
      snapshot,
      widgetId,
      candidateColumns,
      candidateRows,
      minimum,
    );

    if (!committedItems) {
      cancelDrag();
      return false;
    }

    const newDocument: DashboardLayoutDocument = {
      version: DASHBOARD_LAYOUT_VERSION,
      items: committedItems,
      mobileOrder: buildMobileOrderForCommit(mode, widgetId, session.mobileOrder),
    };

    if (session.commitCallback) {
      session.commitCallback(newDocument);
    }

    cleanup();
    return true;
  };

  const cancelResize = (): void => {
    if (store.active() && session.mode === 'resize') {
      cancelDrag();
    }
  };

  const applyResize = (
    widgetId: number,
    candidateColumns: number,
    candidateRows: number,
    currentItems: DashboardLayoutItem[],
    mobileOrder: number[],
    onCommit: (document: DashboardLayoutDocument) => void,
  ): boolean => {
    const minimum = getWidgetMinimumSize();
    const committedItems = commitDesktopResize(
      currentItems,
      widgetId,
      candidateColumns,
      candidateRows,
      minimum,
    );

    if (!committedItems) {
      return false;
    }

    onCommit({
      version: DASHBOARD_LAYOUT_VERSION,
      items: committedItems,
      mobileOrder: buildMobileOrderForCommit('resize', widgetId, mobileOrder),
    });
    return true;
  };

  return { beginResize, updateResizePreview, commitResize, cancelResize, applyResize };
}
