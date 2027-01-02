import { computed, effect, inject, isDevMode, resource, untracked } from '@angular/core';
import { withDevtools, withDevToolsStub, withResource } from '@ngrx-toolkit/core';
import {
  patchState,
  signalStore,
  signalStoreFeature,
  withComputed,
  withHooks,
  withProps,
  withState,
} from '@ngrx/signals';
import { setAllEntities, withEntities } from '@ngrx/signals/entities';
import { widgetsDirectory } from '../../catalog/widgets.registry';
import { DashboardLayoutDocument, Widget } from '../../dashboard.model';
import { DashboardService } from '../../dashboard.service';
import { cloneLayoutItems } from '../placement/dashboard-placement.helper';
import { initialState, type LayoutItemWithWidget } from './dashboard-persistence-slice';
import { withDashboardPersistenceMethods } from './dashboard-persistence-store-methods';
import { withDashboardPersistenceMutations } from './dashboard-persistence-store-mutations';

const withBase = signalStoreFeature(
  withState(initialState),
  withProps(() => ({ _dataService: inject(DashboardService) })),
  withResource(({ _dataService }) => ({
    layout: resource({ loader: () => _dataService.fetchWidgets() }),
  })),
  withEntities<Widget>(),
);

export const DashboardPersistenceStore = signalStore(
  withBase,
  (isDevMode() ? withDevtools : withDevToolsStub)('DashboardPersistenceStore'),
  withDashboardPersistenceMutations,
  withComputed(store => ({
    error: computed(() =>
      store.layoutError()
        ? ('dashboardLoadError' as const)
        : store._saveLayoutError()
          ? ('dashboardSaveError' as const)
          : ('' as const),
    ),
  })),
  withComputed(({ entities, mobileOrder, entityMap, items }) => {
    const layoutDocument = computed((): DashboardLayoutDocument => ({
      version: 1,
      items: cloneLayoutItems(items()),
      mobileOrder: [...mobileOrder()],
    }));

    return {
      widgetsToAdd: computed(() => {
        const addedIds = entities().map(w => w.id);
        return widgetsDirectory.filter(w => !addedIds.includes(w.id));
      }),
      layoutDocument,
      layoutItems: computed((): LayoutItemWithWidget[] => {
        const widgetMap = entityMap();
        return items()
          .map(item => {
            const widget = widgetMap[item.widgetId];
            if (!widget) {
              return null;
            }
            return { ...item, widget };
          })
          .filter((item): item is LayoutItemWithWidget => item !== null);
      }),
      mobileWidgets: computed(() => {
        const doc = layoutDocument();
        const widgetMap = entityMap();
        return doc.mobileOrder
          .map(id => {
            const widget = widgetMap[id];
            if (!widget) {
              return null;
            }
            const item = doc.items.find(i => i.widgetId === id);
            const rows = item?.rows ?? widget.rows ?? 1;
            return { widget, rows };
          })
          .filter((entry): entry is { widget: Widget; rows: number } => entry !== null);
      }),
    };
  }),
  withDashboardPersistenceMethods,
  withHooks({
    onInit(store) {
      effect(() => {
        const data = store.layoutValue();
        if (!data) return;
        patchState(store, setAllEntities(data.widgets), {
          loaded: true,
          mobileOrder: data.mobileOrder,
          items: cloneLayoutItems(data.items),
        });
      });
      effect(() => {
        if (!store.loaded()) return;
        const layout = store.layoutDocument();
        untracked(() => void store._saveLayout(layout));
      });
    },
  }),
);

export type { LayoutItemWithWidget } from './dashboard-persistence-slice';
