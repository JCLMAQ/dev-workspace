import { Component, input } from '@angular/core';

@Component({
  selector: 'lib-dashboard-drag-ghost',
  template: `
    <div
      [class.invalid]="!valid()"
      [style.left.px]="x()"
      [style.top.px]="y()"
      [style.width.px]="width()"
      [style.height.px]="height()"
      aria-hidden="true"
    ></div>
  `,
})
export class DashboardDragGhostComponent {
  x = input.required<number>();
  y = input.required<number>();
  width = input.required<number>();
  height = input.required<number>();
  valid = input.required<boolean>();
}
