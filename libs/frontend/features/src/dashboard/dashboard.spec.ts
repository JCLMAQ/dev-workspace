import { describe, it, expect, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Dashboard } from './dashboard';

describe('Dashboard integration', () => {
  it('renders the persisted widgets and releases the grid observer on destroy', async () => {
    localStorage.setItem('dashboardLayout', JSON.stringify({
      version: 1,
      items: [{ widgetId: 6, row: 1, column: 1, rows: 3, columns: 3 }],
      mobileOrder: [6],
    }));
    const disconnect = vi.fn();
    const originalObserver = globalThis.ResizeObserver;
    globalThis.ResizeObserver = vi.fn(function () { return {
      observe: vi.fn(), unobserve: vi.fn(), disconnect,
    }; }) as unknown as typeof ResizeObserver;
    try {
      TestBed.configureTestingModule({ imports: [Dashboard] });
      const fixture = TestBed.createComponent(Dashboard);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('lib-widget')).toBeTruthy();
      expect(fixture.nativeElement.textContent).toContain('Vues');
      fixture.destroy();
      expect(disconnect).toHaveBeenCalled();
    } finally {
      globalThis.ResizeObserver = originalObserver;
      localStorage.clear();
    }
  });
});

it('renders the default dashboard and persists adding and removing a widget', async () => {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  });
  localStorage.clear();
  try {
    const fixture = TestBed.createComponent(Dashboard);
    const root: HTMLElement = fixture.nativeElement;
    const update = async () => {
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    await update();
    expect(root.querySelectorAll('lib-widget')).toHaveLength(8);
    expect(root.querySelectorAll('workspace-analytics svg')).toHaveLength(1);
    expect(root.querySelectorAll('workspace-videos a')).toHaveLength(3);
    root.querySelector<HTMLButtonElement>('lib-dashboard-header button')!.click();
    await update();
    root.querySelector<HTMLButtonElement>('lib-widgets-panel button')!.click();
    await update();
    const card = root.querySelector<HTMLElement>('[data-widget-id="2"]')!;
    expect(card.textContent).toContain('Derniers commentaires');
    expect(JSON.parse(localStorage.getItem('dashboardLayout')!).items).toHaveLength(9);
    card.dispatchEvent(new MouseEvent('mouseenter'));
    await update();
    card.querySelector<HTMLButtonElement>('.remove button')!.click();
    await update();
    card.querySelector<HTMLButtonElement>('lib-widget-options .error')!.click();
    await update();
    expect(root.querySelector('[data-widget-id="2"]')).toBeNull();
    expect(JSON.parse(localStorage.getItem('dashboardLayout')!).items).toHaveLength(8);
    fixture.destroy();
  } finally {
    vi.unstubAllGlobals();
    localStorage.clear();
  }
});
