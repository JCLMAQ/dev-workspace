import { patchState, signalStoreFeature, type, withMethods } from '@ngrx/signals';
import type { EntityState } from '@ngrx/signals/entities';
import { addEntities, removeEntity, updateEntity } from '@ngrx/signals/entities';
import { widgetsDirectory } from '../../catalog/widgets.registry';
import { DashboardLayoutDocument, DashboardLayoutItem, Widget } from '../../dashboard.model';
import { compactVertically } from '../placement/dashboard-placement.engine';
import { cloneLayoutItems } from '../placement/dashboard-placement.helper';
import type { DashboardPersistenceState } from './dashboard-persistence-slice';

export const withDashboardPersistenceMethods = signalStoreFeature(
  {
    state: type<DashboardPersistenceState & EntityState<Widget>>(),
  },
  withMethods(store => {
    const updateWidget = (id: number, data: Partial<Widget>): void => {
      const updatedItems = store.items().map(item =>
        item.widgetId === id
          ? {
              ...item,
              rows: data.rows ?? item.rows,
              columns: data.columns ?? item.columns,
            }
          : item,
      );
      patchState(store, updateEntity({ id, changes: { ...data } }), {
        items: updatedItems,
      });
    };

    const removeWidget = (id: number): void => {
      const updatedItems = compactVertically(
        store.items().filter(item => item.widgetId !== id),
      ).map(item => ({
        widgetId: item.widgetId,
        column: item.column,
        row: item.row,
        columns: item.columns,
        rows: item.rows,
      }));

      const remainingIds = new Set(updatedItems.map(item => item.widgetId));

      patchState(store, removeEntity(id), {
        mobileOrder: store.mobileOrder().filter(widgetId => remainingIds.has(widgetId)),
        items: updatedItems,
      });
    };

    const setLayoutDocument = (document: DashboardLayoutDocument): void => {
      const entityMap = store.entityMap();
      const widgetsToInsert: Widget[] = [];
      const sizeUpdates: { id: number; columns: number; rows: number }[] = [];

      for (const item of document.items) {
        if (entityMap[item.widgetId]) {
          const existing = entityMap[item.widgetId];
          if (existing.columns !== item.columns || existing.rows !== item.rows) {
            sizeUpdates.push({
              id: item.widgetId,
              columns: item.columns,
              rows: item.rows,
            });
          }
          continue;
        }

        const catalogEntry = widgetsDirectory.find(widget => widget.id === item.widgetId);
        if (!catalogEntry) {
          continue;
        }

        widgetsToInsert.push({
          ...catalogEntry,
          rows: item.rows,
          columns: item.columns,
        });
      }

      const knownIds = new Set<number>([
        ...Object.keys(entityMap).map(Number),
        ...widgetsToInsert.map(widget => widget.id),
      ]);

      const newMobileOrder = document.mobileOrder.filter(id => knownIds.has(id));
      const newLayoutItems = cloneLayoutItems(
        document.items.filter(item => knownIds.has(item.widgetId)),
      );

      if (widgetsToInsert.length > 0) {
        patchState(store, addEntities(widgetsToInsert), {
          mobileOrder: newMobileOrder,
          items: newLayoutItems,
        });
      } else {
        patchState(store, {
          mobileOrder: newMobileOrder,
          items: newLayoutItems,
        });
      }

      for (const update of sizeUpdates) {
        patchState(
          store,
          updateEntity({
            id: update.id,
            changes: {
              columns: update.columns,
              rows: update.rows,
            },
          }),
        );
      }
    };

    const getLayoutItems = (): DashboardLayoutItem[] => {
      return cloneLayoutItems(store.items());
    };

    return {
      updateWidget,
      removeWidget,
      setLayoutDocument,
      getLayoutItems,
    };
  }),
);
