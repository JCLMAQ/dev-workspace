import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { I18n } from '@workspace/frontend-ui/i18n';
import {
  Component, inject,
  output,
  signal
} from '@angular/core';
import {
  WidgetAddDragStartEvent,
  WidgetsPanelComponent,
} from '../widgets-panel/widgets-panel.component';

@Component({
  selector: 'lib-dashboard-header',
  imports: [MatButtonModule, MatIconModule, WidgetsPanelComponent],
  template: `
    <div>
      <div><h2>{{ i18n.text('dashboard') }}</h2><small>{{ i18n.text('demo') }}</small></div>
      @if (widgetsOpen()) {
        <lib-widgets-panel
          id="dashboard-widgets-panel"
          (widgetAddDragStart)="widgetAddDragStart.emit($event)"
        />
      }
      <button matButton="filled"
        type="button"
        [attr.aria-expanded]="widgetsOpen()"
        aria-controls="dashboard-widgets-panel"
        (click)="widgetsOpen.set(!widgetsOpen())"
      >
        <mat-icon [fontIcon]="widgetsOpen() ? 'close' : 'add_circle'" />
        {{ i18n.text('widgets') }}
      </button>
    </div>
  `,
})
export class DashboardHeaderComponent {
  readonly i18n = inject(I18n);
  widgetsOpen = signal(false);

  widgetAddDragStart = output<WidgetAddDragStartEvent>();
}
