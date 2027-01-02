import { DashboardLayoutDocument, DashboardLayoutItem } from '../../dashboard.model';
import {
  type DisplacedWidget,
  type DragInteractionMode,
  type DragPreviewState,
} from '../drag/dashboard-drag-preview';
import { InteractionInputKind, KeyboardMovePhase } from '../drag/dashboard-keyboard.helper';
import { DashboardGridMetrics, LayoutMode } from '../grid/widget-resize.types';
import { PlacementItem } from '../placement/dashboard-placement.engine';

export type {
  DisplacedWidget,
  DragInteractionMode,
  DragPreviewState,
  InteractionInputKind,
  KeyboardMovePhase,
};

export type DragSessionBindings = {
  currentItems: DashboardLayoutItem[];
  mobileOrder: number[];
  metrics: DashboardGridMetrics;
  onCommit: (document: DashboardLayoutDocument) => void;
  onCleanup: () => void;
};

export type DragHostCallbacks = {
  onCommit: (document: DashboardLayoutDocument) => void;
  onSessionStart: () => void;
  onSessionEnd: () => void;
};

export type DragCoordinatorState = {
  active: boolean;
  mode: DragInteractionMode | null;
  layoutMode: LayoutMode | null;
  inputKind: InteractionInputKind | null;
  keyboardPhase: KeyboardMovePhase;
  preview: DragPreviewState | null;
  snapshotItems: DashboardLayoutItem[] | null;
  previewItems: PlacementItem[] | null;
  previewMobileOrder: number[] | null;
  displacedWidgets: DisplacedWidget[];
  announcement: string;
};

export const initialState: DragCoordinatorState = {
  active: false,
  mode: null,
  layoutMode: null,
  inputKind: null,
  keyboardPhase: 'idle',
  preview: null,
  snapshotItems: null,
  previewItems: null,
  previewMobileOrder: null,
  displacedWidgets: [],
  announcement: '',
};
