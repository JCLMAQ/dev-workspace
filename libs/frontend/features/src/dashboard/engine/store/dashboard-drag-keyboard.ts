import { patchState } from '@ngrx/signals';
import { DASHBOARD_LAYOUT_VERSION } from '../../dashboard.model';
import {
  buildDragPreviewState,
  buildRowsById,
  mobileStartTopForWidget,
} from '../drag/dashboard-drag-preview';
import { nudgeCandidateOrigin } from '../drag/dashboard-keyboard.helper';
import { GRID_COLUMNS } from '../grid/dashboard-grid.helper';
import {
  calculateMobileReorderDisplacements,
  commitDesktopMove,
  computeMobileStackTops,
} from '../placement/dashboard-placement.engine';
import { cloneLayoutItems } from '../placement/dashboard-placement.helper';
import type { DragContext, DragStore, EndDrag } from './dashboard-drag-context';
import { keyboardPreview } from './dashboard-drag-keyboard-preview';
import type { DragSessionBindings } from './dashboard-drag-slice';

export function keyboardCommands(store: DragStore, session: DragContext, cleanup: EndDrag) {
  const cancelDrag = cleanup;
  const i18n = store._i18n;
  const { publishDesktopKeyboardPreview, publishMobileKeyboardPreview } = keyboardPreview(
    store,
    session,
  );
  const handleKeyboardDocumentKey = (event: KeyboardEvent): void => {
    if (!store.keyboardLifted()) {
      return;
    }

    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        cancelKeyboardMove();
        return;
      case 'ArrowLeft':
      case 'ArrowRight':
      case 'ArrowUp':
      case 'ArrowDown':
        event.preventDefault();
        nudgeKeyboardMove(event.key);
        return;
      case ' ':
      case 'Enter':
        event.preventDefault();
        dropKeyboardMove();
        return;
      default:
        return;
    }
  };

  const beginKeyboardMove = (
    widgetId: number,
    widgetLabel: string,
    bindings: DragSessionBindings,
  ): boolean => {
    if (store.active()) {
      cancelDrag();
    }

    const { currentItems, mobileOrder, metrics, onCommit, onCleanup } = bindings;

    const widget = currentItems.find(item => item.widgetId === widgetId);
    if (!widget) {
      return false;
    }

    session.mode = 'move';
    session.layoutMode = metrics.layoutMode;
    session.widgetId = widgetId;
    session.widgetLabel = widgetLabel;
    session.widgetColumns = metrics.layoutMode === 'mobile' ? GRID_COLUMNS : widget.columns;
    session.widgetRows = widget.rows;
    session.metrics = metrics;
    session.mobileOrder = [...mobileOrder];
    session.commitCallback = onCommit;
    session.cleanupCallback = onCleanup;

    const snapshotItems = cloneLayoutItems(currentItems);

    patchState(store, {
      active: true,
      mode: 'move',
      layoutMode: metrics.layoutMode,
      inputKind: 'keyboard',
      keyboardPhase: 'lifted',
      snapshotItems,
      previewItems: snapshotItems,
      previewMobileOrder: metrics.layoutMode === 'mobile' ? [...mobileOrder] : null,
      displacedWidgets: [],
      announcement: '',
    });

    switch (metrics.layoutMode) {
      case 'desktop':
        publishDesktopKeyboardPreview(
          snapshotItems,
          widgetId,
          widget.column,
          widget.row,
          metrics,
          false,
        );
        break;
      case 'mobile': {
        const startIndex = mobileOrder.indexOf(widgetId);
        publishMobileKeyboardPreview(snapshotItems, widgetId, Math.max(0, startIndex), false);
        break;
      }
      default: {
        const _exhaustive: never = metrics.layoutMode;
        return _exhaustive;
      }
    }

    session.documentKeyHandler = handleKeyboardDocumentKey;
    document.addEventListener('keydown', session.documentKeyHandler);
    return true;
  };

  const nudgeKeyboardMove = (key: string): void => {
    if (!store.keyboardLifted() || session.widgetId === null || !session.metrics) {
      return;
    }

    const snapshot = store.snapshotItems();
    const preview = store.preview();
    if (!snapshot || !preview) {
      return;
    }

    switch (session.layoutMode) {
      case 'desktop': {
        const columnDelta = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0;
        const rowDelta = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
        if (columnDelta === 0 && rowDelta === 0) {
          return;
        }

        const next = nudgeCandidateOrigin(
          preview.candidateColumn,
          preview.candidateRow,
          session.widgetColumns,
          columnDelta,
          rowDelta,
        );

        if (next.column === preview.candidateColumn && next.row === preview.candidateRow) {
          return;
        }

        publishDesktopKeyboardPreview(
          snapshot,
          session.widgetId,
          next.column,
          next.row,
          session.metrics,
          true,
        );
        return;
      }
      case 'mobile': {
        if (key !== 'ArrowUp' && key !== 'ArrowDown') {
          return;
        }

        const currentOrder = store.previewMobileOrder() ?? session.mobileOrder;
        const fromIndex = currentOrder.indexOf(session.widgetId);
        if (fromIndex < 0) {
          return;
        }

        const withoutActive = currentOrder.filter(id => id !== session.widgetId);
        const insertIndex = Math.max(
          0,
          Math.min(withoutActive.length, fromIndex + (key === 'ArrowUp' ? -1 : 1)),
        );

        // Rebuild against the live preview order so successive nudges stack.
        const nextOrder = [
          ...withoutActive.slice(0, insertIndex),
          session.widgetId,
          ...withoutActive.slice(insertIndex),
        ];

        if (!session.metrics) {
          return;
        }

        const rowsById = buildRowsById(snapshot);
        const tops = computeMobileStackTops(nextOrder, rowsById, session.metrics.rowTrackPx);
        const ghostY = tops.get(session.widgetId) ?? 0;
        const ghostWidthPx = GRID_COLUMNS * session.metrics.columnStep - 16;
        const ghostHeightPx = session.widgetRows * session.metrics.rowTrackPx - 16;
        const displacedWidgets = calculateMobileReorderDisplacements(
          session.mobileOrder,
          nextOrder,
          rowsById,
          session.metrics.rowTrackPx,
          session.widgetId,
        );

        const position = insertIndex + 1;
        const mobileStartTop = mobileStartTopForWidget(
          session.widgetId,
          snapshot,
          session.mobileOrder,
          session.metrics.rowTrackPx,
        );

        patchState(store, {
          preview: buildDragPreviewState(
            session.widgetId,
            0,
            ghostY,
            ghostWidthPx,
            ghostHeightPx,
            1,
            position,
            true,
            snapshot.find(item => item.widgetId === session.widgetId),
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
          previewMobileOrder: nextOrder,
          previewItems: snapshot,
          displacedWidgets: displacedWidgets.map(entry => ({
            ...entry,
            offsetX: 0,
          })),
          announcement: i18n.text('widgetIndex', {
            label: session.widgetLabel,
            position,
            total: nextOrder.length,
          }),
        });
        return;
      }
      case null:
        return;
      default: {
        const _exhaustive: never = session.layoutMode;
        return _exhaustive;
      }
    }
  };

  const dropKeyboardMove = (): void => {
    if (!store.keyboardLifted() || session.widgetId === null) {
      return;
    }

    const dropAnnouncement = i18n.text('widgetDropped', { label: session.widgetLabel });

    switch (session.layoutMode) {
      case 'desktop': {
        const preview = store.preview();
        const snapshot = store.snapshotItems();
        if (!preview || !snapshot || !preview.valid) {
          cancelDrag(i18n.text('widgetCancelled', { label: session.widgetLabel }));
          return;
        }

        const committedItems = commitDesktopMove(
          snapshot,
          preview.widgetId,
          preview.candidateColumn,
          preview.candidateRow,
        );

        if (!committedItems) {
          cancelDrag(i18n.text('widgetCancelled', { label: session.widgetLabel }));
          return;
        }

        if (session.commitCallback) {
          session.commitCallback({
            version: DASHBOARD_LAYOUT_VERSION,
            items: committedItems,
            mobileOrder: [...session.mobileOrder],
          });
        }

        cleanup(dropAnnouncement);
        return;
      }
      case 'mobile': {
        const snapshot = store.snapshotItems();
        const previewOrder = store.previewMobileOrder();
        if (!snapshot || !previewOrder) {
          cancelDrag(i18n.text('widgetCancelled', { label: session.widgetLabel }));
          return;
        }

        if (session.commitCallback) {
          session.commitCallback({
            version: DASHBOARD_LAYOUT_VERSION,
            items: cloneLayoutItems(snapshot),
            mobileOrder: [...previewOrder],
          });
        }

        cleanup(dropAnnouncement);
        return;
      }
      case null:
        cancelDrag();
        return;
      default: {
        const _exhaustive: never = session.layoutMode;
        return _exhaustive;
      }
    }
  };

  const cancelKeyboardMove = (): void => {
    if (!store.keyboardLifted()) {
      cancelDrag();
      return;
    }

    const announcement = i18n.text('widgetCancelled', { label: session.widgetLabel });
    cancelDrag(announcement);
  };

  return { beginKeyboardMove, nudgeKeyboardMove, dropKeyboardMove, cancelKeyboardMove };
}
