import { computed, inject } from '@angular/core';
import type { StateSignals } from '@ngrx/signals';
import { I18n } from '@workspace/frontend-ui/i18n';
import { DashboardDragCoordinator } from '../../engine/drag/dashboard-drag.coordinator';
import { DashboardViewStore } from '../../engine/stores/dashboard-view.store';
import type { WidgetLocalState } from './widget.state';
import {
  displayColumnSpan,
  getWidgetMinimumSize,
  GRID_COLUMNS,
  spanToColumnExtent,
  spanToRowExtent,
} from '../../engine/grid/dashboard-grid.helper';

export function widgetComputed(store: StateSignals<WidgetLocalState>) {
  const i18n = inject(I18n);
  const dragCoordinator = inject(DashboardDragCoordinator);
  const viewStore = inject(DashboardViewStore);
  const minSize = computed(getWidgetMinimumSize);

  const displayColumns = computed(() =>
    displayColumnSpan(
      store.previewColumns(),
      store.gridMetrics().availableColumns,
    ),
  );

  const gridArea = computed(() => {
    const mode = store.layoutMode();

    if (mode === 'mobile') {
      return `auto / 1 / span ${store.previewRows()} / span ${GRID_COLUMNS}`;
    }

    const row = store.row();

    const column = store.column();

    return `${row} / ${column} / span ${store.previewRows()} / span ${displayColumns()}`;
  });

  const resizeActive = computed(() => store.activeAxis() !== null);

  const contextualControlsVisible = computed(() => {
    const widgetId = store.widget()?.id;

    const keyboardActiveId = dragCoordinator.keyboardActiveWidgetId();

    const thisWidgetLifted =
      widgetId !== undefined && keyboardActiveId === widgetId;

    return (
      store.hovered() ||
      store.focusWithin() ||
      store.touchSelected() ||
      store.showOptions() ||
      store.activeAxis() !== null ||
      thisWidgetLifted
    );
  });

  const resizeMetrics = computed(
    () => store.interactionGridMetrics() ?? store.gridMetrics(),
  );

  const contentWidthPx = computed(() => {
    if (
      store.activeAxis() !== 'horizontal' ||
      store.previewExtentPx() === null
    ) {
      return null;
    }

    return store.previewExtentPx();
  });

  const contentHeightPx = computed(() => {
    if (
      store.activeAxis() !== 'vertical' ||
      store.previewExtentPx() === null
    ) {
      return null;
    }

    return store.previewExtentPx();
  });

  const snappedPreviewWidthPx = computed(() => {
    if (store.activeAxis() !== 'horizontal') {
      return null;
    }

    return spanToColumnExtent(
      store.previewColumns(),
      resizeMetrics().columnStep,
    );
  });

  const snappedPreviewHeightPx = computed(() => {
    if (store.activeAxis() !== 'vertical') {
      return null;
    }

    return spanToRowExtent(store.previewRows(), resizeMetrics().rowTrackPx);
  });

  const displacementX = computed(() => {
    const widgetId = store.widgetId();

    return widgetId === null ? 0 : viewStore.getDisplacementX(widgetId);
  });

  const displacementY = computed(() => {
    const widgetId = store.widgetId();

    return widgetId === null ? 0 : viewStore.getDisplacementY(widgetId);
  });

  const isKeyboardLifted = computed(() => {
    const widgetId = store.widgetId();

    return (
      widgetId !== null &&
      dragCoordinator.keyboardActiveWidgetId() === widgetId
    );
  });

  const isActiveDragPreview = computed(() => {
    const widgetId = store.widgetId();

    const active = dragCoordinator.activeWidgetDisplacement();

    return (
      dragCoordinator.dragging() &&
      widgetId !== null &&
      active?.widgetId === widgetId
    );
  });

  const isActiveWidgetDisplacement = computed(() => {
    const widgetId = store.widgetId();

    const active = dragCoordinator.activeWidgetDisplacement();

    return widgetId !== null && active?.widgetId === widgetId;
  });

  const displacementTransform = computed(() => {
    const x = displacementX();

    const y = displacementY();

    if (x === 0 && y === 0) {
      return 'none';
    }

    return `translate(${x}px, ${y}px)`;
  });

  const displacementTransition = computed(() => {
    if (store.reducedMotion() || isActiveWidgetDisplacement()) {
      return 'none';
    }

    if (!dragCoordinator.dragging() && !dragCoordinator.resizing()) {
      return 'none';
    }

    return 'transform 300ms ease-out';
  });

  const ariaLabel = computed(() => {
    const widget = store.widget();

    return widget ? i18n.text(widget.label) : 'Widget';
  });

  return {
    minSize,
    displayColumns,
    gridArea,
    resizeActive,
    contextualControlsVisible,
    contentWidthPx,
    contentHeightPx,
    snappedPreviewWidthPx,
    snappedPreviewHeightPx,
    displacementX,
    displacementY,
    isKeyboardLifted,
    isActiveDragPreview,
    isActiveWidgetDisplacement,
    displacementTransform,
    displacementTransition,
    ariaLabel,
  };
}
