import { MatCardModule } from '@angular/material/card';
import {
  Component,
  ElementRef,
  inject,
  input
} from '@angular/core';

import { NgComponentOutlet } from '@angular/common';

import { WidgetHeaderComponent } from './widget-header/widget-header.component';

import { WidgetOptionsComponent } from './widget-options/widget-options.component';

import { WidgetResizeHandleComponent } from './widget-resize-handle/widget-resize-handle.component';

import { WidgetStore } from './store/widget-store';

@Component({
  selector: 'lib-widget',

  providers: [WidgetStore],

  imports: [
    MatCardModule,
    WidgetHeaderComponent,

    WidgetOptionsComponent,

    WidgetResizeHandleComponent,

    NgComponentOutlet,
  ],

  template: `
    <div
      class="tile"
      [class.lifted]="store.isKeyboardLifted()"
    >
      <mat-card appearance="outlined"
        class="card"
        [style.width.px]="store.contentWidthPx()"
        [style.height.px]="store.contentHeightPx()"
        [style.background-color]="
          store.widget()?.backgroundColor ?? 'var(--mat-sys-surface-container-low)'
        "
        [style.color]="store.widget()?.color ?? 'inherit'"
      >
        <lib-widget-header (dragStart)="onDragStart($event)" />

        @if (store.widget(); as widget) {
          <mat-card-content class="widget-body">
            <ng-container [ngComponentOutlet]="widget.content" [ngComponentOutletInputs]="{ id: widget.id }" />
          </mat-card-content>
        }

        @if (store.showOptions()) {
          <lib-widget-options />
        }

        <div class="sr-only" aria-live="polite">
          {{ store.resizeAnnouncement() }}
        </div>
      </mat-card>

      @if (store.snappedPreviewWidthPx() !== null) {
        <div
          class="preview horizontal"
          [style.width.px]="store.snappedPreviewWidthPx()"
          aria-hidden="true"
        ></div>
      }
      @if (store.snappedPreviewHeightPx() !== null) {
        <div
          class="preview vertical"
          [style.height.px]="store.snappedPreviewHeightPx()"
          aria-hidden="true"
        ></div>
      }

      @if (
        !store.showOptions() &&
        !store.isActiveDragPreview() &&
        !store.isKeyboardLifted()
      ) {
        @if (store.layoutMode() === 'desktop') {
          <lib-widget-resize-handle axis="horizontal" />
        }

        <lib-widget-resize-handle axis="vertical" />
      }
    </div>
  `,

  host: {
    '[style.grid-area]': 'store.gridArea()',

    '[style.transform]': 'store.displacementTransform()',

    '[style.transition]': 'store.displacementTransition()',

    '[class.moving]': 'store.isActiveDragPreview()',

    '[class.overflow-visible]': 'store.resizeActive()',

    tabindex: '0',

    role: 'group',

    '[attr.aria-label]': 'store.ariaLabel()',

    '[attr.data-widget-id]': 'widgetId()',

    '(mouseenter)': 'store.setHovered(true)',

    '(mouseleave)': 'store.setHovered(false)',

    '(focusin)': 'store.setFocusWithin(true)',

    '(focusout)': 'onFocusOut($event)',

    '(pointerdown)': 'onPointerDown($event)',
  },
})
export class WidgetComponent {
  readonly store = inject(WidgetStore);

  private readonly elementRef = inject(ElementRef<HTMLElement>);

  widgetId = input.required<number>();

  constructor() {
    this.store.initialize(this.widgetId);
  }

  onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;

    if (next instanceof Node && event.currentTarget instanceof Node) {
      if (event.currentTarget.contains(next)) {
        return;
      }
    }

    this.store.setFocusWithin(false);

    this.store.setTouchSelected(false);
  }

  onPointerDown(event: PointerEvent): void {
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      this.store.setTouchSelected(true);
    }
  }

  onDragStart(event: PointerEvent): void {
    this.store.beginPointerMove(event, this.elementRef.nativeElement);
  }
}
