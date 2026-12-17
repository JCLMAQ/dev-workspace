import { I18n, type MessageKey } from '@workspace/frontend-ui/i18n';
import { afterNextRender, ChangeDetectionStrategy, Component, ElementRef, inject, Injector, linkedSignal, signal, viewChild } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ProjectsApi, type ProjectsQuery } from '@workspace/frontend-data-access/graphql/api';
import { RestApi } from '@workspace/frontend-data-access/rest/api';
import { IamAccess } from './iam-access';
import { IamSettings } from './iam-settings';
import { Layout } from '@workspace/frontend-ui/layout';
import { Panel } from '@workspace/frontend-ui/panel';
import type { ProjectSummary, ThemeColor } from '@workspace/shared-types';

@Component({
  selector: 'workspace-app',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IamAccess, IamSettings, Layout, Panel],
  template: `
    <workspace-layout #layout [accountThemeColor]="rest.accountThemeColor()"
      [savingThemeColor]="savingThemeColor()" (themeColorSelected)="saveThemeColor($event)"
      [loginAvailable]="!rest.token()" (loginRequested)="showGuest('login')">
      <nav layout-navigation class="workspace-nav" [attr.aria-label]="i18n.text('workspace')">
        @if (rest.token()) {
          <button type="button" [disabled]="busy()" [attr.aria-current]="view() === 'projects' ? 'page' : null"
            [attr.aria-label]="i18n.text('projects')" [title]="i18n.text('projects')" (click)="show('projects'); layout.dismissMenu()">
            <span class="nav-icon" aria-hidden="true" data-icon="▤"></span><span class="nav-label">{{ i18n.text('projects') }}</span>
          </button>
          <button type="button" [disabled]="busy()" [attr.aria-current]="view() === 'security' ? 'page' : null"
            [attr.aria-label]="i18n.text('security')" [title]="i18n.text('security')" (click)="show('security'); layout.dismissMenu()">
            <span class="nav-icon" aria-hidden="true" data-icon="⚿"></span><span class="nav-label">{{ i18n.text('security') }}</span>
          </button>
          <button type="button" [disabled]="busy()" [attr.aria-label]="i18n.text('logout')" [title]="i18n.text('logout')"
            (click)="signOut(); layout.dismissMenu()">
            <span class="nav-icon" aria-hidden="true" data-icon="⇥"></span><span class="nav-label">{{ i18n.text('logout') }}</span>
          </button>
        } @else {
          <button type="button" [attr.aria-current]="guestView() === 'home' ? 'page' : null"
            [attr.aria-label]="i18n.text('home')" [title]="i18n.text('home')" (click)="layout.dismissMenu(); showGuest('home')">
            <span class="nav-icon" aria-hidden="true" data-icon="⌂"></span><span class="nav-label">{{ i18n.text('home') }}</span>
          </button>
        }
      </nav>
      <div class="workspace-content" #access tabindex="-1">
        <workspace-panel>
          @if (rest.token()) {
            @if (view() === 'security') {
              <workspace-iam-settings (totpActivated)="signOut(true)" />
            } @else {
              <h2>{{ i18n.text('projects') }}</h2>
              <form (submit)="create($event, name)">
                <label for="name">{{ i18n.text('projectName') }}</label>
                <input #name id="name" required maxlength="100" />
                <button [disabled]="busy()">{{ i18n.text('createProject') }}</button>
              </form>
              <ul>
                @for (project of projects(); track project.id) {
                  <li><strong>{{ project.name }}</strong><span>{{ project.owner.email }}</span></li>
                } @empty {
                  <li>{{ i18n.text('emptyProjects') }}</li>
                }
              </ul>
              <button class="secondary" type="button" [disabled]="busy()" (click)="loadRest()">{{ i18n.text('restList') }}</button>
              @if (restProjects(); as summary) {
                <p>{{ i18n.text('restProjects', { count: summary.length }) }}</p>
              }
            }
          } @else if (guestView() === 'login') {
            @if (notice()) { <p role="status">{{ i18n.text(notice()) }}</p> }
            <workspace-iam-access (authenticated)="onAuthenticated()" />
          } @else {
            <h2>{{ i18n.text('welcome') }}</h2>
            <p>{{ i18n.text('welcomeBody') }}</p>
            <button type="button" (click)="showGuest('login')">{{ i18n.text('signIn') }}</button>
          }
          @if (busy()) { <p role="status">{{ i18n.text('loading') }}</p> }
          @if (error()) { <p role="alert">{{ i18n.text(error()) }}</p> }
          @if (themeColorError()) { <p role="alert">{{ i18n.text(themeColorError()) }}</p> }
        </workspace-panel>
      </div>
    </workspace-layout>
  `,
})
export class Workspace {
  protected readonly i18n = inject(I18n);
  protected readonly rest = inject(RestApi);
  private readonly api = inject(ProjectsApi);
  private readonly injector = inject(Injector);
  private readonly access = viewChild.required<ElementRef<HTMLElement>>('access');
  protected readonly view = signal<'projects' | 'security'>('projects');
  protected readonly guestView = signal<'home' | 'login'>('home');
  protected readonly notice = signal<MessageKey | ''>('');
  protected readonly projects = signal<ProjectsQuery['projects']>([]);
  protected readonly restProjects = signal<ProjectSummary[] | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal<MessageKey | ''>('');
  protected readonly savingThemeColor = linkedSignal({
    source: this.rest.sessionGeneration,
    computation: () => false,
  });
  protected readonly themeColorError = linkedSignal({
    source: this.rest.sessionGeneration,
    computation: (): MessageKey | '' => '',
  });

  protected async saveThemeColor(color: ThemeColor) {
    if (this.savingThemeColor()) return;
    const generation = this.rest.sessionGeneration();
    this.savingThemeColor.set(true);
    this.themeColorError.set('');
    try {
      await firstValueFrom(this.rest.saveThemeColor(color));
    } catch {
      if (generation === this.rest.sessionGeneration()) {
        this.themeColorError.set('themeSaveError');
      }
    } finally {
      if (generation === this.rest.sessionGeneration()) this.savingThemeColor.set(false);
    }
  }

  protected show(view: 'projects' | 'security') {
    this.error.set('');
    this.view.set(view);
  }

  protected showGuest(view: 'home' | 'login') {
    this.guestView.set(view);
    afterNextRender({ write: () => this.access().nativeElement.focus() }, { injector: this.injector });
  }

  protected onAuthenticated() {
    this.notice.set('');
    this.projects.set([]);
    this.restProjects.set(null);
    this.view.set('projects');
    return this.run(() => this.refresh());
  }

  protected create(event: Event, input: HTMLInputElement) {
    event.preventDefault();
    return this.run(async () => {
      await firstValueFrom(this.api.create(input.value));
      input.value = '';
      this.restProjects.set(null);
      await this.refresh();
    });
  }

  protected loadRest() {
    return this.run(async () => this.restProjects.set(await firstValueFrom(this.rest.projects())));
  }

  protected signOut(totpActivated = false) {
    this.rest.signOut();
    this.showGuest(totpActivated ? 'login' : 'home');
    this.notice.set(totpActivated ? 'totpActivated' : '');
    this.projects.set([]);
    this.restProjects.set(null);
    this.error.set('');
  }

  private async refresh() {
    const { data } = await firstValueFrom(this.api.list());
    this.projects.set(data?.projects ?? []);
  }

  private async run(action: () => Promise<void>) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await action();
    } catch (error) {
      const status = (error as { status?: number }).status;
      const code = (error as { errors?: Array<{ extensions?: { code?: string } }> })
        .errors?.[0]?.extensions?.code;
      if (code === 'UNAUTHENTICATED' || status === 401) {
        this.signOut();
        this.guestView.set('login');
        this.error.set('sessionExpired');
      } else {
        this.error.set('operationFailed');
      }
    } finally {
      this.busy.set(false);
    }
  }
}
