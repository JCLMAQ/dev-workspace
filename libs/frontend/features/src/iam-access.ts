import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { RestApi } from '@workspace/frontend-data-access/rest/api';

type Mode = 'login' | 'register' | 'forgot' | 'reset' | 'validate';

@Component({
  selector: 'workspace-iam-access',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>{{ title() }}</h2>
    @if (mode() === 'login' || mode() === 'register') {
      <form (submit)="authenticate($event, email.value, password.value, code.value)">
        <label for="auth-email">Adresse e-mail</label>
        <input #email id="auth-email" type="email" required maxlength="254" autocomplete="username" />
        <label for="auth-password">Mot de passe</label>
        <input #password id="auth-password" type="password" required minlength="12" maxlength="128"
          [autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'" />
        <label for="auth-code" [hidden]="mode() !== 'login'">Code 2FA (si activée)</label>
        <input #code id="auth-code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6"
          autocomplete="one-time-code" [hidden]="mode() !== 'login'" [disabled]="mode() !== 'login'" />
        <button [disabled]="busy()">{{ mode() === 'login' ? 'Se connecter' : 'S’inscrire' }}</button>
      </form>
    } @else if (mode() === 'forgot') {
      <form (submit)="forgot($event, email.value)">
        <label for="forgot-email">Adresse e-mail</label>
        <input #email id="forgot-email" type="email" required maxlength="254" autocomplete="email" />
        <button [disabled]="busy()">Demander un code de récupération</button>
      </form>
    } @else {
      <form (submit)="submitCode($event, token.value, password.value)">
        <label for="mail-code">Code reçu par e-mail</label>
        <input #token id="mail-code" required minlength="64" maxlength="64" pattern="[a-f0-9]{64}"
          autocomplete="one-time-code" spellcheck="false" />
        <label for="reset-password" [hidden]="mode() !== 'reset'">Nouveau mot de passe</label>
        <input #password id="reset-password" type="password" minlength="12" maxlength="128"
          autocomplete="new-password" [required]="mode() === 'reset'" [hidden]="mode() !== 'reset'"
          [disabled]="mode() !== 'reset'" />
        <button [disabled]="busy()">{{ mode() === 'reset' ? 'Réinitialiser le mot de passe' : 'Valider l’adresse' }}</button>
      </form>
    }
    <div class="actions">
      @if (mode() !== 'login') {
        <button class="secondary" type="button" [disabled]="busy()" (click)="show('login')">Revenir à la connexion</button>
      }
      @if (mode() === 'login') {
        <button class="secondary" type="button" [disabled]="busy()" (click)="show('register')">Créer un compte</button>
        <button class="secondary" type="button" [disabled]="busy()" (click)="show('forgot')">Mot de passe oublié</button>
      }
      @if (mode() === 'forgot' || mode() === 'login') {
        <button class="secondary" type="button" [disabled]="busy()" (click)="show('reset')">J’ai un code de récupération</button>
      }
      @if (mode() === 'login') {
        <button class="secondary" type="button" [disabled]="busy()" (click)="show('validate')">J’ai un code de validation</button>
      }
    </div>
    @if (notice()) { <p role="status">{{ notice() }}</p> }
    @if (error()) { <p role="alert">{{ error() }}</p> }
  `,
})
export class IamAccess {
  private readonly rest = inject(RestApi);
  readonly authenticated = output<void>();

  protected readonly mode = signal<Mode>('login');
  protected readonly busy = signal(false);
  protected readonly notice = signal('');
  protected readonly error = signal('');
  protected readonly title = computed(() => ({
    login: 'Connexion',
    register: 'Créer un compte',
    forgot: 'Mot de passe oublié',
    reset: 'Réinitialiser le mot de passe',
    validate: 'Valider l’adresse e-mail',
  })[this.mode()]);

  protected show(mode: Mode) {
    this.mode.set(mode);
    this.notice.set('');
    this.error.set('');
  }

  protected authenticate(event: Event, email: string, password: string, code: string) {
    const mode = this.mode() === 'register' ? 'register' : 'login';
    return this.run(event, async () => {
      await firstValueFrom(this.rest.authenticate(mode, { email, password }, code));
      this.authenticated.emit();
    });
  }

  protected forgot(event: Event, email: string) {
    return this.run(event, async () => {
      await firstValueFrom(this.rest.forgotPassword(email));
      this.mode.set('reset');
      this.notice.set('Si un compte correspond à cette adresse, un code de récupération sera envoyé.');
    });
  }

  protected submitCode(event: Event, token: string, password: string) {
    return this.run(event, async () => {
      if (this.mode() === 'reset') {
        await firstValueFrom(this.rest.resetPassword(token, password));
        this.notice.set('Mot de passe réinitialisé. Connectez-vous avec le nouveau mot de passe.');
      } else {
        await firstValueFrom(this.rest.validateAccount(token));
        this.notice.set('Adresse validée.');
      }
      this.mode.set('login');
    });
  }

  private async run(event: Event, action: () => Promise<void>) {
    event.preventDefault();
    if (this.busy()) return;
    this.busy.set(true);
    this.notice.set('');
    this.error.set('');
    try {
      await action();
    } catch (error) {
      const status = error instanceof HttpErrorResponse ? error.status : undefined;
      const messages: Record<number, string> = {
        400: this.mode() === 'reset' || this.mode() === 'validate'
          ? 'Le code est invalide ou a expiré.'
          : 'Vérifiez les données saisies.',
        401: 'Identifiants ou code 2FA invalides.',
        409: 'Ce compte existe déjà.',
        429: 'Trop de tentatives. Réessayez dans une minute.',
        503: 'Le service de courriel est indisponible.',
      };
      this.error.set(messages[status ?? 0] ?? 'La demande a échoué. Réessayez.');
    } finally {
      this.busy.set(false);
    }
  }
}
