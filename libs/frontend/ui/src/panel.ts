import { Component } from '@angular/core';
import { MatCardModule } from '@angular/material/card';

@Component({
  selector: 'workspace-panel',
  imports: [MatCardModule],
  template: `
    <mat-card appearance="outlined">
      <mat-card-content><ng-content /></mat-card-content>
    </mat-card>
  `,
  styles: `
    mat-card mat-card-content { padding: clamp(1.2rem, 4vw, 2rem); }
  `,
})
export class Panel {}
