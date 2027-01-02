import { calculateGridMetrics } from '../grid/dashboard-grid.helper';
import { DashboardGridMetrics, LayoutMode } from '../grid/widget-resize.types';

export type DashboardViewState = {
  gridMetrics: DashboardGridMetrics;
  gridContainerHeight: number;
  containerElement: HTMLElement | null;
  gridInteractionCount: number;
  lastLayoutMode: LayoutMode | null;
};

export const initialState: DashboardViewState = {
  gridMetrics: calculateGridMetrics(0),
  gridContainerHeight: 0,
  containerElement: null,
  gridInteractionCount: 0,
  lastLayoutMode: null,
};
