import { I18n } from '@workspace/frontend-ui/i18n';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  input
} from '@angular/core';
import { ResizeAxis } from '../../../engine/grid/widget-resize.types';
import { WidgetStore } from '../store/widget-store';
import { WidgetResizeHandleStore } from './store/widget-resize-handle-store';

@Component({
  selector: 'lib-widget-resize-handle',
  providers: [WidgetResizeHandleStore],
  template: `
    @if (visible() || active()) {
      <div
        role="separator"
        tabindex="0"
        [class]="axis()" [class.active]="active()"
        [style.left.px]="anchorLeftPx()"
        [style.top.px]="anchorTopPx()"
        [attr.aria-orientation]="
          axis() === 'horizontal' ? 'vertical' : 'horizontal'
        "
        [attr.aria-valuenow]="value()"
        [attr.aria-valuemin]="min()"
        [attr.aria-valuemax]="max() ?? null"
        [attr.aria-label]="ariaLabel()"
        (pointerdown)="store.startPointerResize($event)"
        (keydown)="store.handleKeyDown($event)"
      >
        <span aria-hidden="true"></span>
      </div>
    }
  `,
})
export class WidgetResizeHandleComponent {
  private readonly i18n = inject(I18n);
  readonly store = inject(WidgetResizeHandleStore);
  private readonly widgetStore = inject(WidgetStore);

  axis = input.required<ResizeAxis>();

  value = computed(() => this.widgetStore.spanValue(this.axis()));
  min = computed(() => this.widgetStore.spanMin(this.axis()));
  max = computed(() => this.widgetStore.spanMax(this.axis()));
  visible = computed(() => this.widgetStore.contextualControlsVisible());
  active = computed(() => this.widgetStore.activeAxis() === this.axis());
  ariaLabel = computed(() => {
    const widget = this.widgetStore.widget();
    return widget ? this.i18n.text(this.axis() === 'horizontal' ? 'widgetWidth' : 'widgetHeight', {
      label: this.i18n.text(widget.label),
    }) : '';
  });

  /** Follow continuous content edge while resizing; otherwise stick to the host edge. */
  anchorLeftPx = computed(() => {
    if (this.axis() !== 'horizontal') {
      return null;
    }
    return this.widgetStore.contentWidthPx();
  });

  anchorTopPx = computed(() => {
    if (this.axis() !== 'vertical') {
      return null;
    }
    return this.widgetStore.contentHeightPx();
  });

  constructor() {
    this.store.syncAxis(this.axis);
    inject(DestroyRef).onDestroy(() => this.store.destroy());
  }
}
