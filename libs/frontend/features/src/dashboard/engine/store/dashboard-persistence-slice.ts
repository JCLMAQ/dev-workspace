import { DashboardLayoutItem, Widget } from '../../dashboard.model';

export type LayoutItemWithWidget = DashboardLayoutItem & {
  widget: Widget;
};

export type DashboardPersistenceState = {
  loaded: boolean;
  mobileOrder: number[];
  items: DashboardLayoutItem[];
};

export const initialState: DashboardPersistenceState = {
  loaded: false,
  mobileOrder: [],
  items: [],
};
