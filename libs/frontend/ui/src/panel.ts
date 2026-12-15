import { Component } from '@angular/core';

@Component({
  selector: 'workspace-panel',
  template: '<section><ng-content /></section>',
  styles: [`
    section {
      background: var(--layout-surface, white);
      border: 1px solid var(--layout-border, #d6e1de);
      border-radius: 12px;
      box-shadow: 0 8px 32px #16362e0a;
      padding: clamp(1.2rem, 4vw, 2rem);
    }
  `],
})
export class Panel {}
