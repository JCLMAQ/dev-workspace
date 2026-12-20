import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { commitMobileAdd } from '../../engine/placement/dashboard-placement.engine';
import { resolveCatalogPlacementSize } from '../../engine/grid/dashboard-layout.helper';
import { I18n } from '@workspace/frontend-ui/i18n';
import {
  Component,
  inject,
  output
} from '@angular/core';
import { DashboardPersistenceStore } from '../../engine/stores/dashboard-persistence.store';
import { Widget } from '../../dashboard.model';

export type WidgetAddDragStartEvent = {
  event: PointerEvent;
  widgetId: number;
};

@Component({
  imports: [MatButtonModule, MatCardModule, MatIconModule],
  selector: 'lib-widgets-panel',
  template: `
    <mat-card appearance="raised">
      <mat-card-title>
        <mat-icon fontIcon="widgets" />
        {{ i18n.text('widgets') }}
      </mat-card-title>
      @for (widget of store.widgetsToAdd(); track widget.id) {
        <button
          type="button"
          matButton="outlined"
          [attr.aria-label]="i18n.text('addWidget', { label: i18n.text(widget.label) })"
          (pointerdown)="onAddPointerDown($event, widget)"
          (click)="add(widget)"
        >
          {{ i18n.text(widget.label) }}
        </button>
      } @empty {
        <p>{{ i18n.text('allAdded') }}</p>
      }
    </mat-card>
  `,
})
export class WidgetsPanelComponent {
  readonly i18n = inject(I18n);
  store = inject(DashboardPersistenceStore);

  widgetAddDragStart = output<WidgetAddDragStartEvent>();

  onAddPointerDown(event: PointerEvent, widget: Widget): void {
    if (event.button !== 0) {
      return;
    }

    this.emitAddDragStart(event, widget);
  }

  add(widget: Widget): void {
    const size = resolveCatalogPlacementSize(widget.id);
    if (!size) return;
    const result = commitMobileAdd(this.store.items(), this.store.mobileOrder(), {
      widgetId: widget.id, ...size,
    });
    if (result) this.store.setLayoutDocument({ version: 1, ...result });
  }

  private emitAddDragStart(event: PointerEvent, widget: Widget): void {
    this.widgetAddDragStart.emit({
      event,
      widgetId: widget.id,
    });
  }
}
