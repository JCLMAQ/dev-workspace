import { Signal } from '@angular/core';
import type { StateSignals, WritableStateSource } from '@ngrx/signals';
import { I18n } from '@workspace/frontend-ui/i18n';
import { DashboardLayoutDocument } from '../../dashboard.model';
import { type DragInteractionMode } from '../drag/dashboard-drag-preview';
import { DashboardDragSession } from '../drag/dashboard-drag.session';
import { DashboardGridMetrics, LayoutMode } from '../grid/widget-resize.types';
import type { DragCoordinatorState } from './dashboard-drag-slice';

export type DragStore = StateSignals<DragCoordinatorState> &
  WritableStateSource<DragCoordinatorState> & {
    _i18n: I18n;
    keyboardLifted: Signal<boolean>;
  };

export type EndDrag = (announcement?: string) => void;

// One instance per coordinator. The store owns cancellation and listener cleanup.
export class DragContext {
  currentSession: DashboardDragSession | null = null;
  mode: DragInteractionMode | null = null;
  layoutMode: LayoutMode | null = null;
  widgetId: number | null = null;
  widgetLabel = '';
  widgetColumns = 0;
  widgetRows = 0;
  metrics: DashboardGridMetrics | null = null;
  mobileOrder: number[] = [];
  grabOffsetX = 0;
  grabOffsetY = 0;
  documentKeyHandler: ((event: KeyboardEvent) => void) | null = null;
  commitCallback: ((document: DashboardLayoutDocument) => void) | null = null;
  cleanupCallback: (() => void) | null = null;
}
