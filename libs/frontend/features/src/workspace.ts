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
      <nav layout-navigation class="workspace-nav" aria-label="Espace de travail">
        @if (rest.token()) {
          <button type="button" [disabled]="busy()" [attr.aria-current]="view() === 'projects' ? 'page' : null"
            aria-label="Mes projets" title="Mes projets" (click)="show('projects'); layout.dismissMenu()">
            <span class="nav-icon" aria-hidden="true" data-icon="▤"></span><span class="nav-label">Mes projets</span>
          </button>
          <button type="button" [disabled]="busy()" [attr.aria-current]="view() === 'security' ? 'page' : null"
            aria-label="Sécurité du compte" title="Sécurité du compte" (click)="show('security'); layout.dismissMenu()">
            <span class="nav-icon" aria-hidden="true" data-icon="⚿"></span><span class="nav-label">Sécurité du compte</span>
          </button>
          <button type="button" [disabled]="busy()" aria-label="Déconnexion" title="Déconnexion"
            (click)="signOut(); layout.dismissMenu()">
            <span class="nav-icon" aria-hidden="true" data-icon="⇥"></span><span class="nav-label">Déconnexion</span>
          </button>
        } @else {
          <button type="button" [attr.aria-current]="guestView() === 'home' ? 'page' : null"
            aria-label="Accueil" title="Accueil" (click)="layout.dismissMenu(); showGuest('home')">
            <span class="nav-icon" aria-hidden="true" data-icon="⌂"></span><span class="nav-label">Accueil</span>
          </button>
        }
      </nav>
      <div class="workspace-content" #access tabindex="-1">
        <workspace-panel>
          @if (rest.token()) {
            @if (view() === 'security') {
              <workspace-iam-settings (totpActivated)="signOut(true)" />
            } @else {
              <h2>Mes projets</h2>
              <form (submit)="create($event, name)">
                <label for="name">Nom du projet</label>
                <input #name id="name" required maxlength="100" />
                <button [disabled]="busy()">Créer le projet</button>
              </form>
              <ul>
                @for (project of projects(); track project.id) {
                  <li><strong>{{ project.name }}</strong><span>{{ project.owner.email }}</span></li>
                } @empty {
                  <li>Aucun projet pour le moment.</li>
                }
              </ul>
              <button class="secondary" type="button" [disabled]="busy()" (click)="loadRest()">Consulter la liste REST</button>
              @if (restProjects(); as summary) {
                <p>REST · {{ summary.length }} projet(s)</p>
              }
            }
          } @else if (guestView() === 'login') {
            @if (notice()) { <p role="status">{{ notice() }}</p> }
            <workspace-iam-access (authenticated)="onAuthenticated()" />
          } @else {
            <h2>Bienvenue dans Dev Workspace</h2>
            <p>Connectez-vous pour créer des projets et retrouver votre espace de travail.</p>
            <button type="button" (click)="showGuest('login')">Se connecter</button>
          }
          @if (busy()) { <p role="status">Chargement…</p> }
          @if (error()) { <p role="alert">{{ error() }}</p> }
          @if (themeColorError()) { <p role="alert">{{ themeColorError() }}</p> }
        </workspace-panel>
      </div>
    </workspace-layout>
  `,
})
export class Workspace {
  protected readonly rest = inject(RestApi);
  private readonly api = inject(ProjectsApi);
  private readonly injector = inject(Injector);
  private readonly access = viewChild.required<ElementRef<HTMLElement>>('access');
  protected readonly view = signal<'projects' | 'security'>('projects');
  protected readonly guestView = signal<'home' | 'login'>('home');
  protected readonly notice = signal('');
  protected readonly projects = signal<ProjectsQuery['projects']>([]);
  protected readonly restProjects = signal<ProjectSummary[] | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly savingThemeColor = linkedSignal({
    source: this.rest.sessionGeneration,
    computation: () => false,
  });
  protected readonly themeColorError = linkedSignal({
    source: this.rest.sessionGeneration,
    computation: () => '',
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
        this.themeColorError.set('La couleur du thème n’a pas pu être enregistrée. Réessayez.');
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
    this.notice.set(totpActivated ? '2FA activée. Reconnectez-vous avec un code de votre application.' : '');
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
        this.error.set('Votre session a expiré. Connectez-vous à nouveau.');
      } else {
        this.error.set('L’opération a échoué. Vérifiez les données et réessayez.');
      }
    } finally {
      this.busy.set(false);
    }
  }
}
