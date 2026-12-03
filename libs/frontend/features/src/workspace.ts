import { Component, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ProjectsApi, type ProjectsQuery } from '@workspace/frontend-data-access/graphql/api';
import { RestApi } from '@workspace/frontend-data-access/rest/api';
import { Panel } from '@workspace/frontend-ui/panel';
import type { ProjectSummary } from '@workspace/shared-types';

@Component({
  selector: 'workspace-app',
  imports: [Panel],
  template: `
    <main>
      <header><h1>Dev Workspace</h1></header>
      <workspace-panel>
        @if (rest.token()) {
          <div class="bar">
            <h2>Mes projets</h2>
            <button class="secondary" type="button" [disabled]="busy()" (click)="signOut()">Déconnexion</button>
          </div>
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
        } @else {
          <h2>{{ mode() === 'login' ? 'Connexion' : 'Créer un compte' }}</h2>
          <form (submit)="authenticate($event, email.value, password.value)">
            <label for="email">Adresse e-mail</label>
            <input #email id="email" type="email" required maxlength="254" autocomplete="username" />
            <label for="password">Mot de passe</label>
            <input #password id="password" type="password" required minlength="12" maxlength="128"
              [autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'" />
            <button [disabled]="busy()">{{ mode() === 'login' ? 'Se connecter' : 'S’inscrire' }}</button>
            <button class="secondary" type="button" [disabled]="busy()" (click)="toggleMode()">
              {{ mode() === 'login' ? 'Créer un compte' : 'Revenir à la connexion' }}
            </button>
          </form>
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
  protected readonly mode = signal<'login' | 'register'>('login');
  protected readonly projects = signal<ProjectsQuery['projects']>([]);
  protected readonly restProjects = signal<ProjectSummary[] | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected toggleMode() {
    this.error.set('');
    this.mode.update((mode) => mode === 'login' ? 'register' : 'login');
  }

  protected authenticate(event: Event, email: string, password: string) {
    event.preventDefault();
    return this.run(async () => {
      await firstValueFrom(this.rest.authenticate(this.mode(), { email, password }));
      await this.refresh();
    });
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

  protected signOut() {
    this.rest.signOut();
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
      if (code === 'UNAUTHENTICATED' || (status === 401 && this.rest.token())) {
        this.signOut();
        this.error.set('Votre session a expiré. Connectez-vous à nouveau.');
      } else {
        this.error.set(status === 401 ? 'Identifiants invalides.' : status === 409
          ? 'Ce compte existe déjà.' : 'L’opération a échoué. Vérifiez les données et réessayez.');
      }
    } finally {
      this.busy.set(false);
    }
  }
}
