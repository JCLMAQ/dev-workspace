import {
  Component,
  computed,
  input
} from '@angular/core';
import { DashboardGridMetrics } from '../widget-resize.types';

@Component({
  selector: 'lib-dashboard-grid-overlay',
  template: `
    <div
      class="widget-grid"
      [style.grid-template-columns]="columnTemplate()"
      [style.grid-auto-rows]="rowTrackSize()"
      aria-hidden="true"
    >
      @for (cell of cells(); track cell) {
        <div class="cell"></div>
      }
    </div>
  `,
})
export class DashboardGridOverlayComponent {
  metrics = input.required<DashboardGridMetrics>();
  rows = input.required<number>();

  columnTemplate = computed(
    () => `repeat(${this.metrics().availableColumns}, minmax(0, 1fr))`
  );

  rowTrackSize = computed(() => `${this.metrics().rowTrackPx}px`);

  cells = computed(() => {
    const count = this.metrics().availableColumns * this.rows();
    return Array.from({ length: count }, (_, index) => index);
  });
}
