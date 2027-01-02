import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { I18n } from '@workspace/frontend-ui/i18n';
import {
  Component,
  inject,
  output
} from '@angular/core';
import { isInteractiveHeaderTarget } from '../../../engine/drag/touch-long-press.session';
import { WidgetStore } from '../store/widget-store';

@Component({
  imports: [MatButtonModule, MatIconModule],
  selector: 'lib-widget-header',
  template: `
    @if (store.widget(); as widget) {
    <div
      class="grip"
      tabindex="0"
      [attr.aria-label]="i18n.text('moveWidget', { label: i18n.text(widget.label) })"
      [attr.aria-grabbed]="store.isKeyboardLifted() ? 'true' : 'false'"
      [attr.aria-description]="i18n.text('widgetKeys')"
      [attr.aria-keyshortcuts]="'Space Enter ArrowLeft ArrowRight ArrowUp ArrowDown Escape'"
      (pointerdown)="onHeaderPointerDown($event)"
      (keydown)="store.onHeaderKeyDown($event)"
    >
      <div>
        <mat-icon fontIcon="drag_indicator" />
        <h3>{{ i18n.text(widget.label) }}</h3>
      </div>

      @if (store.contextualControlsVisible() || store.isKeyboardLifted()) {
      <div
        class="remove"
        (pointerdown)="$event.stopPropagation()"
      >
        <button matIconButton
          type="button"
          [attr.aria-label]="i18n.text('deleteWidget', { label: i18n.text(widget.label) })"
          (keydown)="$event.stopPropagation()"
          (click)="store.openOptions()"
        >
          <mat-icon fontIcon="delete_outline" />
        </button>
      </div>
      }
    </div>
    }
  `,
})
export class WidgetHeaderComponent {
  readonly i18n = inject(I18n);
  readonly store = inject(WidgetStore);

  dragStart = output<PointerEvent>();

  onHeaderPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || isInteractiveHeaderTarget(event.target)) {
      return;
    }

    this.store.onHeaderPointerDown();
    this.dragStart.emit(event);
  }
}
