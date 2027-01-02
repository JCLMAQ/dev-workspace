import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { I18n } from '@workspace/frontend-ui/i18n';
import { Component, inject } from '@angular/core';
import { WidgetStore } from '../store/widget-store';

@Component({
  imports: [MatButtonModule, MatIconModule],
  selector: 'lib-widget-options',
  template: `
    @if (store.widget(); as widget) {
    <button matIconButton
      [style.view-transition-name]="'widget-close-' + widget.id"
      type="button"
      class="cancel"
      [attr.aria-label]="i18n.text('closeOptions')"
      (click)="store.closeOptions()"
    >
      <mat-icon fontIcon="close" />
    </button>
    <button matButton="filled"
      [style.view-transition-name]="'widget-delete-' + widget.id"
      type="button"
      class="error"
      (click)="store.removeWidget()"
    >
      {{ i18n.text('confirmDelete') }}
    </button>
    }
  `,
})
export class WidgetOptionsComponent {
  readonly i18n = inject(I18n);
  readonly store = inject(WidgetStore);
}
