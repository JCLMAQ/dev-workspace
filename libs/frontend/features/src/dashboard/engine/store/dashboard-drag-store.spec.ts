import { TestBed } from '@angular/core/testing';
import { expect, it, vi } from 'vitest';
import { calculateGridMetrics } from '../grid/dashboard-grid.helper';
import { DashboardDragCoordinator } from './dashboard-drag-store';

function setup(width: number) {
  TestBed.configureTestingModule({ providers: [DashboardDragCoordinator] });
  const store = TestBed.inject(DashboardDragCoordinator);
  const bindings = {
    currentItems: [
      { widgetId: 1, column: 1, row: 1, columns: 3, rows: 3 },
      { widgetId: 2, column: 1, row: 4, columns: 3, rows: 3 },
    ],
    mobileOrder: [1, 2],
    metrics: calculateGridMetrics(width),
    onCommit: vi.fn(),
    onCleanup: vi.fn(),
  };
  return { store, bindings };
}

function press(key: string) {
  const event = new KeyboardEvent('keydown', { key, cancelable: true });
  document.dispatchEvent(event);
  return event.defaultPrevented;
}

it('commits a desktop move once and releases document keys', () => {
  const { store, bindings } = setup(1440);
  expect(store.beginKeyboardMove(1, 'Widget', bindings)).toBe(true);
  expect(press('ArrowRight')).toBe(true);
  expect(press('Enter')).toBe(true);
  expect(bindings.onCommit).toHaveBeenCalledTimes(1);
  expect(bindings.onCommit.mock.calls[0][0].items[0].column).toBe(2);
  expect(bindings.onCleanup).toHaveBeenCalledTimes(1);
  expect(store.active()).toBe(false);
  expect(press('ArrowRight')).toBe(false);
});

it('cancels a mobile move without committing the preview', () => {
  const { store, bindings } = setup(360);
  expect(store.beginKeyboardMove(1, 'Widget', bindings)).toBe(true);
  expect(press('ArrowDown')).toBe(true);
  expect(store.previewMobileOrder()).toEqual([2, 1]);
  expect(press('Escape')).toBe(true);
  expect(store.previewMobileOrder()).toBeNull();
  expect(bindings.onCommit).not.toHaveBeenCalled();
  expect(bindings.onCleanup).toHaveBeenCalledTimes(1);
  expect(press('Escape')).toBe(false);
});

it('releases pointer capture on cancellation and ignores subsequent events', () => {
  const { store, bindings } = setup(1440);
  const handle = document.createElement('button');
  handle.setPointerCapture = vi.fn();
  handle.releasePointerCapture = vi.fn();
  handle.addEventListener('pointerdown', event =>
    store.startDrag(event, 1, handle, handle, bindings),
  );
  handle.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 7 }));
  expect(store.active()).toBe(true);
  handle.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 7 }));
  handle.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7 }));
  expect(handle.releasePointerCapture).toHaveBeenCalledExactlyOnceWith(7);
  expect(bindings.onCleanup).toHaveBeenCalledTimes(1);
  expect(bindings.onCommit).not.toHaveBeenCalled();
  expect(store.active()).toBe(false);
});
