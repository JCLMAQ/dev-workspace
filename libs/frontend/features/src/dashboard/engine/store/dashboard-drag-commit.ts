import { DASHBOARD_LAYOUT_VERSION, DashboardLayoutDocument } from '../../dashboard.model';
import { buildMobileOrderForCommit } from '../drag/dashboard-drag-preview';
import { resolveCatalogPlacementSize } from '../grid/dashboard-layout.helper';
import { commitDesktopMove, commitMobileAdd } from '../placement/dashboard-placement.engine';
import { cloneLayoutItems } from '../placement/dashboard-placement.helper';
import type { DragContext, DragStore, EndDrag } from './dashboard-drag-context';

export function pointerCommit(store: DragStore, session: DragContext, cleanup: EndDrag) {
  const cancelDrag = cleanup;
  const commitDesktopDrag = (): void => {
    const preview = store.preview();
    const snapshot = store.snapshotItems();
    const mode = session.mode;

    if (!preview || !snapshot || !preview.valid || mode === null) {
      cancelDrag();
      return;
    }

    const committedItems = commitDesktopMove(
      snapshot,
      preview.widgetId,
      preview.candidateColumn,
      preview.candidateRow,
    );

    if (!committedItems) {
      cancelDrag();
      return;
    }

    const newDocument: DashboardLayoutDocument = {
      version: DASHBOARD_LAYOUT_VERSION,
      items: committedItems,
      mobileOrder: buildMobileOrderForCommit(mode, preview.widgetId, session.mobileOrder),
    };

    if (session.commitCallback) {
      session.commitCallback(newDocument);
    }

    cleanup();
  };

  const commitMobileReorder = (): void => {
    const preview = store.preview();
    const snapshot = store.snapshotItems();
    const previewOrder = store.previewMobileOrder();

    if (!preview || !snapshot || !preview.valid || !previewOrder || session.widgetId === null) {
      cancelDrag();
      return;
    }

    const newDocument: DashboardLayoutDocument = {
      version: DASHBOARD_LAYOUT_VERSION,
      items: cloneLayoutItems(snapshot),
      mobileOrder: [...previewOrder],
    };

    if (session.commitCallback) {
      session.commitCallback(newDocument);
    }

    cleanup();
  };

  const commitMobileAddDrag = (): void => {
    const preview = store.preview();
    const snapshot = store.snapshotItems();

    if (!preview || !snapshot || !preview.valid || session.widgetId === null) {
      cancelDrag();
      return;
    }

    const size = resolveCatalogPlacementSize(session.widgetId);
    if (!size) {
      cancelDrag();
      return;
    }

    const existingItems = snapshot.filter(item => item.widgetId !== session.widgetId);
    const committed = commitMobileAdd(existingItems, session.mobileOrder, {
      widgetId: session.widgetId,
      columns: size.columns,
      rows: size.rows,
    });

    if (!committed) {
      cancelDrag();
      return;
    }

    const newDocument: DashboardLayoutDocument = {
      version: DASHBOARD_LAYOUT_VERSION,
      items: committed.items,
      mobileOrder: committed.mobileOrder,
    };

    if (session.commitCallback) {
      session.commitCallback(newDocument);
    }

    cleanup();
  };

  const commitDrag = (): void => {
    switch (session.layoutMode) {
      case 'mobile':
        if (session.mode === 'add') {
          commitMobileAddDrag();
        } else {
          commitMobileReorder();
        }
        return;
      case 'desktop':
        commitDesktopDrag();
        return;
      case null:
        cancelDrag();
        return;
      default: {
        const _exhaustive: never = session.layoutMode;
        return _exhaustive;
      }
    }
  };

  return { commitDrag };
}
