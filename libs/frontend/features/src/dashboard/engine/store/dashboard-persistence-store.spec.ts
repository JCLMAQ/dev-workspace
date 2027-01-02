import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DashboardLayoutDocument, UserDashboard } from '../../dashboard.model';
import { DashboardService } from '../../dashboard.service';
import { hydrateLayoutDocument } from '../grid/dashboard-layout.helper';
import { DashboardPersistenceStore } from './dashboard-persistence-store';

describe('Dashboard persistence lifecycle', () => {
  const layout: DashboardLayoutDocument = {
    version: 1,
    items: [{ widgetId: 6, row: 1, column: 1, rows: 3, columns: 3 }],
    mobileOrder: [6],
  };
  let resolveLoad: (data: UserDashboard) => void;
  let rejectLoad: (reason: Error) => void;
  let saveLayout: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    const loading = new Promise<UserDashboard>((resolve, reject) => {
      resolveLoad = resolve;
      rejectLoad = reject;
    });
    saveLayout = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      providers: [
        DashboardPersistenceStore,
        { provide: DashboardService, useValue: { fetchWidgets: () => loading, saveLayout } },
      ],
    });
  });

  async function flush(): Promise<void> {
    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();
    TestBed.tick();
  }

  it('waits for hydration before saving and saves removal of the final widget', async () => {
    const store = TestBed.inject(DashboardPersistenceStore);
    TestBed.tick();
    expect(saveLayout).not.toHaveBeenCalled();
    resolveLoad(hydrateLayoutDocument(layout));
    await flush();
    expect(store.loaded()).toBe(true);
    expect(saveLayout).toHaveBeenLastCalledWith(layout);
    store.removeWidget(6);
    await flush();
    expect(saveLayout).toHaveBeenLastCalledWith({ version: 1, items: [], mobileOrder: [] });
  });

  it('does not overwrite storage after a failed load', async () => {
    const store = TestBed.inject(DashboardPersistenceStore);
    rejectLoad(new Error('Corrupt storage'));
    await flush();
    store.setLayoutDocument(layout);
    await flush();
    expect(store.loaded()).toBe(false);
    expect(saveLayout).not.toHaveBeenCalled();
  });

  it('reports a failed save and recovers on the next change', async () => {
    saveLayout.mockRejectedValueOnce(new Error('Storage full'));
    const store = TestBed.inject(DashboardPersistenceStore);
    resolveLoad(hydrateLayoutDocument(layout));
    await flush();
    expect(store.error()).toBe('dashboardSaveError');
    store.removeWidget(6);
    await flush();
    expect(store.error()).toBe('');
    expect(saveLayout).toHaveBeenCalledTimes(2);
  });
});
