import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { I18n } from '@workspace/frontend-ui/i18n';
import { WorkspaceStore } from './store/workspace-store';
import { afterNextRender, effect, ChangeDetectionStrategy, Component, ElementRef, inject, Injector, viewChild } from '@angular/core';
import { Dashboard } from '../dashboard/dashboard';
import { IamAccess } from '../iam-access/iam-access';
import { IamSettings } from '../iam-settings/iam-settings';
import { Layout } from '@workspace/frontend-ui/layout';
import { Panel } from '@workspace/frontend-ui/panel';

@Component({
  providers: [WorkspaceStore],
  selector: 'workspace-app',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, MatProgressBarModule, MatListModule, MatIconModule, Dashboard, IamAccess, IamSettings, Layout, Panel],
  templateUrl: './workspace.html',
})
export class Workspace {
  protected readonly i18n = inject(I18n);
  protected readonly store = inject(WorkspaceStore);
  private readonly injector = inject(Injector);
  private readonly access = viewChild.required<ElementRef<HTMLElement>>('access');

  constructor() {
    effect(() => {
      if (this.store.error() === 'sessionExpired') this.focusGuest();
    });
  }

  protected async create(event: Event, input: HTMLInputElement) {
    event.preventDefault();
    if (await this.store.create(input.value)) input.value = '';
  }

  protected signOut(totpActivated = false) {
    this.store.signOut(totpActivated);
    this.focusGuest();
  }

  protected showGuest(view: 'home' | 'login') {
    this.store.showGuest(view);
    this.focusGuest();
  }

  private focusGuest() {
    afterNextRender({
      write: () => {
        const content = this.access().nativeElement;
        (content.querySelector<HTMLInputElement>('#auth-email') ?? content).focus();
      },
    }, { injector: this.injector });
  }
}
