import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ProjectsApi, type ProjectsQuery } from '@workspace/frontend-data-access/graphql/api';
import { RestApi } from '@workspace/frontend-data-access/rest/api';
import { IamAccess } from './iam-access';
import { IamSettings } from './iam-settings';
import { Panel } from '@workspace/frontend-ui/panel';
import type { ProjectSummary } from '@workspace/shared-types';

@Component({
  selector: 'workspace-app',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IamAccess, IamSettings, Panel],
  template: `
    <main>
      <header><h1>Dev Workspace</h1></header>
      <workspace-panel>
        @if (rest.token()) {
          <nav class="actions workspace-nav" aria-label="Espace de travail">
            <button type="button" class="secondary" [disabled]="busy()" [attr.aria-current]="view() === 'projects' ? 'page' : null"
              (click)="show('projects')">Mes projets</button>
            <button type="button" class="secondary" [disabled]="busy()" [attr.aria-current]="view() === 'security' ? 'page' : null"
              (click)="show('security')">Sécurité du compte</button>
            <button class="secondary" type="button" [disabled]="busy()" (click)="signOut()">Déconnexion</button>
          </nav>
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
        } @else {
          @if (notice()) { <p role="status">{{ notice() }}</p> }
          <workspace-iam-access (authenticated)="onAuthenticated()" />
        }
        @if (busy()) { <p role="status">Chargement…</p> }
        @if (error()) { <p role="alert">{{ error() }}</p> }
      </workspace-panel>
    </main>
  `,
})
export class Workspace {
  protected readonly rest = inject(RestApi);
  private readonly api = inject(ProjectsApi);
  protected readonly view = signal<'projects' | 'security'>('projects');
  protected readonly notice = signal('');
  protected readonly projects = signal<ProjectsQuery['projects']>([]);
  protected readonly restProjects = signal<ProjectSummary[] | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected show(view: 'projects' | 'security') {
    this.error.set('');
    this.view.set(view);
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
        this.error.set('Votre session a expiré. Connectez-vous à nouveau.');
      } else {
        this.error.set('L’opération a échoué. Vérifiez les données et réessayez.');
      }
    } finally {
      this.busy.set(false);
    }
  }
}
