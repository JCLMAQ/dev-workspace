import {
  ViewEncapsulation,
  AfterViewInit,
  Component,
  ElementRef,
  inject,
  OnDestroy,
  viewChild
} from '@angular/core';
import { DashboardHeaderComponent } from './shell/dashboard-header/dashboard-header.component';
import { I18n } from '@workspace/frontend-ui/i18n';
import { DashboardPersistenceStore } from './engine/stores/dashboard-persistence.store';
import { DashboardViewStore } from './engine/stores/dashboard-view.store';
import { WidgetComponent } from './shell/widget/widget.component';
import { DashboardGridLayoutController } from './engine/grid/dashboard-grid-layout';
import { DashboardGridOverlayComponent } from './engine/grid/dashboard-grid-overlay/dashboard-grid-overlay.component';
import { DashboardDragCoordinator } from './engine/drag/dashboard-drag.coordinator';
import { DashboardDragGhostComponent } from './engine/drag/dashboard-drag-ghost/dashboard-drag-ghost.component';
import { WidgetAddDragStartEvent } from './shell/widgets-panel/widgets-panel.component';

@Component({
  selector: 'lib-dashboard',
  styleUrl: './dashboard.css',
  encapsulation: ViewEncapsulation.None,
  imports: [
    WidgetComponent,
    DashboardHeaderComponent,
    DashboardGridOverlayComponent,
    DashboardDragGhostComponent,
  ],
  template: `
    <div>
      @if (persistenceStore.error(); as error) {
        <p role="alert">{{ i18n.text(error) }}</p>
      }
      @if (persistenceStore.loaded()) {
        <lib-dashboard-header (widgetAddDragStart)="onWidgetAddDragStart($event)" />
      }

      <div class="sr-only" aria-live="assertive" aria-atomic="true">
        {{ dragCoordinator.liveAnnouncement() }}
      </div>

      <div class="board">
        @if (
          viewStore.layoutMode() === 'desktop' &&
          (viewStore.showGridOverlay() || dragCoordinator.dragging())
        ) {
          <lib-dashboard-grid-overlay
            [metrics]="viewStore.gridMetrics()"
            [rows]="viewStore.overlayRowCount()"
          />
        }

        @if (
          dragCoordinator.showDragGhost() && dragCoordinator.ghostPosition();
          as ghost
        ) {
          <lib-dashboard-drag-ghost
            [x]="ghost.x"
            [y]="ghost.y"
            [width]="ghost.width"
            [height]="ghost.height"
            [valid]="ghost.valid"
          />
        }

        <div
          #dashboard
          class="widget-grid"
          [style.grid-template-columns]="viewStore.gridColumnTemplate()"
          [style.grid-auto-rows]="viewStore.gridAutoRows()"
        >
          @if (viewStore.layoutMode() === 'desktop') {
            @for (item of persistenceStore.layoutItems(); track item.widgetId) {
              <lib-widget [widgetId]="item.widgetId" />
            }
          } @else {
            @for (
              entry of persistenceStore.mobileWidgets();
              track entry.widget.id
            ) {
              <lib-widget [widgetId]="entry.widget.id" />
            }
          }
        </div>
      </div>
    </div>
  `,
  providers: [
    DashboardPersistenceStore,
    DashboardViewStore,
    DashboardDragCoordinator,
  ],
})
export default class DashboardComponent implements AfterViewInit, OnDestroy {
  readonly i18n = inject(I18n);
  dashboard = viewChild.required<ElementRef<HTMLElement>>('dashboard');

  persistenceStore = inject(DashboardPersistenceStore);
  viewStore = inject(DashboardViewStore);
  dragCoordinator = inject(DashboardDragCoordinator);

  private layoutController: DashboardGridLayoutController | null = null;

  ngAfterViewInit(): void {
    const container = this.dashboard().nativeElement;
    this.viewStore.registerContainer(container);

    this.layoutController = new DashboardGridLayoutController(
      container,
      (metrics, containerHeight) => {
        this.viewStore.setGridMetrics(metrics, containerHeight);
      },
    );
    this.layoutController.start();

  }

  ngOnDestroy(): void {
    this.layoutController?.destroy();
    this.layoutController = null;
    this.viewStore.registerContainer(null);
    this.dragCoordinator.forceCancel();
  }

  onWidgetAddDragStart(event: WidgetAddDragStartEvent): void {
    this.viewStore.beginWidgetPointerAdd(event);
  }
}
