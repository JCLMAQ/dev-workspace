import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Component, computed, inject, input } from '@angular/core';
import { I18n } from '@workspace/frontend-ui/i18n';

@Component({
  selector: 'workspace-metric',
  imports: [MatIconModule],
  template: `
    @if (metrics[id()]; as metric) {
      <strong>{{ metric.value }}</strong>
      <span><mat-icon fontIcon="trending_up" /> {{ metric.delta }}</span> {{ i18n.text(metric.period) }}
    }
  `,
  styles: `
    :host { container-type: inline-size; display: block; font-size: .88rem; }
    strong { display: block; margin: 1rem 0 .65rem; font-size: clamp(1rem, 19cqi, 2.4rem); }
    mat-icon { vertical-align: middle; }
    span { font-weight: 600; }
  `,
})
export class Metric {
  readonly i18n = inject(I18n);
  readonly id = input.required<number>();
  readonly metrics: Record<number, { value: string; delta: string; period: 'lastDays' | 'usual' }> = {
    5: { value: '25 020', delta: '+502', period: 'lastDays' },
    6: { value: '43 500', delta: '+2 020', period: 'lastDays' },
    7: { value: '1 200 h', delta: '+66 h', period: 'usual' },
    8: { value: '$55.90', delta: '+$20', period: 'usual' },
  };
}

@Component({
  selector: 'workspace-analytics',
  template: `
    <strong>{{ i18n.text('views') }}</strong>
    <div class="plot">
      <svg viewBox="0 0 500 140" preserveAspectRatio="none" aria-hidden="true">
        <polygon [attr.points]="'0,140 ' + points + ' 500,140'" fill="currentColor" opacity=".14"/>
        <polyline [attr.points]="points" stroke="currentColor" stroke-width="3"
          vector-effect="non-scaling-stroke" fill="none"/>
      </svg>
      @for (value of views; track $index) {
        <div [style.left.%]="$index * 20">
          <span [style.bottom.%]="(value - 95) * 5 / 1.4">{{ value }}</span>
          <small>{{ months()[$index] }}</small>
        </div>
      }
    </div>
  `,
  styles: `
    :host { display: block; height: 100%; min-height: 135px; min-width: 215px; }
    .plot { position: relative; margin: 1rem 1.25rem 0; height: calc(100% - 5rem);
      background: repeating-linear-gradient(to top, var(--mat-sys-outline-variant) 0 1px, transparent 1px 25%); }
    svg { width: 100%; height: 100%; color: var(--mat-sys-primary); }
    .plot div { position: absolute; top: 0; height: 100%; text-align: center; }
    span, small { white-space: nowrap; position: absolute; transform: translateX(-50%); font-size: .8rem; }
    small { top: calc(100% + .5rem); }
  `,
})
export class Analytics {
  readonly id = input.required<number>();
  readonly i18n = inject(I18n);
  readonly views = [100, 102, 105, 110, 115, 120];
  readonly points = this.views.map((v, i) => i * 100 + ',' + (140 - (v - 95) * 5)).join(' ');
  readonly months = computed(() => {
    const format = new Intl.DateTimeFormat(this.i18n.language(), { month: 'short' });
    return this.views.map((_, i) => format.format(new Date(2025, 7 + i, 1)));
  });
}

@Component({
  selector: 'workspace-traffic',
  imports: [MatProgressBarModule],
  template: `
    @for (source of sources; track source.name) {
      <div>{{ i18n.text(source.name) }} <b>{{ source.value }}%</b></div>
      <mat-progress-bar [value]="source.value" [attr.aria-label]="i18n.text(source.name)" />
    }
  `,
  styles: `
    div { display: flex; justify-content: space-between; gap: .5rem; font-size: .88rem; }
    mat-progress-bar { margin-block: .4rem 1rem; }
  `,
})
export class Traffic {
  readonly id = input.required<number>();
  readonly i18n = inject(I18n);
  readonly sources = [
    { name: 'search', value: 43.6 }, { name: 'suggested', value: 25.8 },
    { name: 'direct', value: 9.2 }, { name: 'external', value: 6.2 }, { name: 'browse', value: 5.7 },
  ] as const;
}

@Component({
  selector: 'workspace-videos',
  imports: [MatListModule, MatIconModule],
  template: `
    <mat-nav-list [attr.aria-label]="i18n.text(id() === 3 ? 'video' : 'published')">
      @for (video of videos.slice(0, id() === 3 ? 1 : 3); track video.id) {
        <a mat-list-item [href]="'https://www.youtube.com/watch?v=' + video.id" target="_blank" rel="noopener noreferrer">
          <mat-icon matListItemIcon fontIcon="play_circle" />
          <span matListItemTitle>{{ video.title }}</span>
          <span matListItemLine>{{ i18n.date(video.date) }}</span>
        </a>
      }
    </mat-nav-list>
  `,
})
export class Videos {
  readonly id = input.required<number>();
  readonly i18n = inject(I18n);
  readonly videos = [
    { id: 'Irf4aZC3LPY', title: 'Building a Modern Angular Dashboard', date: '2025-03-12' },
    { id: 'MtTAfjiZxtk', title: 'Customizing Dashboard Widgets', date: '2025-02-04' },
    { id: 'I13uAoOGU_4', title: 'Angular Material 3 Theming Walkthrough', date: '2025-01-18' },
  ];
}

@Component({
  selector: 'workspace-comments',
  imports: [MatListModule],
  template: `
    <mat-list>
      <mat-list-item lines="3"><b matListItemTitle>Ahmed</b>Nice video! I learnt a lot :) When will you post the next one?</mat-list-item>
      <mat-list-item lines="3"><b matListItemTitle>Carlos</b>Need some details about this...how did you do this exactly?</mat-list-item>
      <mat-list-item lines="3"><b matListItemTitle>Gerard</b>Is this possible to do with Angular Material?</mat-list-item>
    </mat-list>
  `,
})
export class Comments {
  readonly id = input.required<number>();
}

@Component({
  selector: 'workspace-ideas',
  template: `<p>{{ i18n.text('ideaBody') }}</p>`,
})
export class Ideas {
  readonly id = input.required<number>();
  readonly i18n = inject(I18n);
}
