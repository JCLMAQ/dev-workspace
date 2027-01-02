import { ResizeAxis } from '../../../../engine/grid/widget-resize.types';

export type WidgetResizeHandleState = {
  axis: ResizeAxis;
};

export const initialState: WidgetResizeHandleState = { axis: 'horizontal' };
