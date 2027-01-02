import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { I18n } from '@workspace/frontend-ui/i18n';
import { WorkspaceStore } from './workspace.store';
import { afterNextRender, effect, ChangeDetectionStrategy, Component, ElementRef, inject, Injector, viewChild } from '@angular/core';
import { Dashboard } from './dashboard/dashboard';
import { IamAccess } from './iam-access';
import { IamSettings } from './iam-settings';
import { Layout } from '@workspace/frontend-ui/layout';
import { Panel } from '@workspace/frontend-ui/panel';

@Component({
  providers: [WorkspaceStore],
  selector: 'workspace-app',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, MatProgressBarModule, MatListModule, MatIconModule, Dashboard, IamAccess, IamSettings, Layout, Panel],
  template: `
    <workspace-layout #layout [accountThemeColor]="store.accountThemeColor()"
      [savingThemeColor]="store.savingThemeColor()" (themeColorSelected)="store.saveThemeColor($event)"
      [authenticated]="store.authenticated()" [logoutDisabled]="store.busy()"
      (loginRequested)="showGuest('login')" (logoutRequested)="signOut()">
      <nav layout-navigation class="workspace-nav" [attr.aria-label]="i18n.text('workspace')">
        <mat-action-list>
          @if (store.authenticated()) {
            <button mat-list-item type="button" [disabled]="store.busy()" [attr.aria-current]="store.view() === 'dashboard' ? 'page' : null"
              [attr.aria-label]="i18n.text('dashboard')" [title]="i18n.text('dashboard')" (click)="store.show('dashboard'); layout.dismissMenu()">
              <mat-icon matListItemIcon fontIcon="dashboard" /><span matListItemTitle class="nav-label">{{ i18n.text('dashboard') }}</span>
            </button>
            <button mat-list-item type="button" [disabled]="store.busy()" [attr.aria-current]="store.view() === 'projects' ? 'page' : null"
              [attr.aria-label]="i18n.text('projects')" [title]="i18n.text('projects')" (click)="store.show('projects'); layout.dismissMenu()">
              <mat-icon matListItemIcon fontIcon="folder" /><span matListItemTitle class="nav-label">{{ i18n.text('projects') }}</span>
            </button>
            <button mat-list-item type="button" [disabled]="store.busy()" [attr.aria-current]="store.view() === 'security' ? 'page' : null"
              [attr.aria-label]="i18n.text('security')" [title]="i18n.text('security')" (click)="store.show('security'); layout.dismissMenu()">
              <mat-icon matListItemIcon fontIcon="security" /><span matListItemTitle class="nav-label">{{ i18n.text('security') }}</span>
            </button>
          } @else {
            <button mat-list-item type="button" [attr.aria-current]="store.guestView() === 'home' ? 'page' : null"
              [attr.aria-label]="i18n.text('home')" [title]="i18n.text('home')" (click)="layout.dismissMenu(); showGuest('home')">
              <mat-icon matListItemIcon fontIcon="home" /><span matListItemTitle class="nav-label">{{ i18n.text('home') }}</span>
            </button>
          }
        </mat-action-list>
      </nav>
      <div [class.workspace-content]="!store.authenticated() || store.view() !== 'dashboard'" #access tabindex="-1">
        @if (store.authenticated() && store.view() === 'dashboard') {
          @defer (on immediate) {
            <lib-dashboard />
          } @loading {
            <mat-progress-bar mode="indeterminate" [attr.aria-label]="i18n.text('loading')" />
          } @error {
            <p role="alert">{{ i18n.text('operationFailed') }}</p>
          }
          @if (store.themeColorError()) { <p role="alert">{{ i18n.text(store.themeColorError()) }}</p> }
        } @else {
          <workspace-panel>
            @if (store.authenticated()) {
              @if (store.view() === 'security') {
                <workspace-iam-settings (totpActivated)="signOut(true)" />
              } @else {
                <h2>{{ i18n.text('projects') }}</h2>
                <form (submit)="create($event, name)">
                  <mat-form-field appearance="outline" subscriptSizing="dynamic">
                    <mat-label>{{ i18n.text('projectName') }}</mat-label>
                    <input matInput #name id="name" required maxlength="100" />
                  </mat-form-field>
                  <button matButton="filled" [disabled]="store.busy()">{{ i18n.text('createProject') }}</button>
                </form>
                <mat-list>
                  @for (project of store.projects(); track project.id) {
                    <mat-list-item><strong matListItemTitle>{{ project.name }}</strong><span matListItemLine>{{ project.owner.email }}</span></mat-list-item>
                  } @empty {
                    <mat-list-item>{{ i18n.text('emptyProjects') }}</mat-list-item>
                  }
                </mat-list>
                <button matButton="outlined" type="button" [disabled]="store.busy()" (click)="store.loadRest()">{{ i18n.text('restList') }}</button>
                @if (store.restProjects(); as summary) {
                  <p>{{ i18n.text('restProjects', { count: summary.length }) }}</p>
                }
              }
            } @else if (store.guestView() === 'login') {
              @if (store.notice()) { <p role="status">{{ i18n.text(store.notice()) }}</p> }
              <workspace-iam-access (authenticated)="store.onAuthenticated()" />
            } @else {
              <h2>{{ i18n.text('welcome') }}</h2>
              <p>{{ i18n.text('welcomeBody') }}</p>
              <button matButton="filled" type="button" (click)="showGuest('login')">{{ i18n.text('signIn') }}</button>
            }
            @if (store.busy()) { <mat-progress-bar mode="indeterminate" [attr.aria-label]="i18n.text('loading')" /> }
            @if (store.error()) { <p role="alert">{{ i18n.text(store.error()) }}</p> }
            @if (store.themeColorError()) { <p role="alert">{{ i18n.text(store.themeColorError()) }}</p> }
          </workspace-panel>
        }
      </div>
    </workspace-layout>
  `,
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
