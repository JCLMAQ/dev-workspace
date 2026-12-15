import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  RestApi, type ApiKeySummary, type CreatedApiKey, type TotpEnrollment,
} from '@workspace/frontend-data-access/rest/api';

@Component({
  selector: 'workspace-iam-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe],
  template: `
    <h2>Sécurité du compte</h2>

    <section class="account-section" aria-labelledby="email-validation">
      <h3 id="email-validation">Validation de l’adresse e-mail</h3>
      <button class="secondary" type="button" [disabled]="busy()" (click)="requestValidation()">Envoyer un code</button>
      <form (submit)="validate($event, validationCode)">
        <label for="validation-code">Code reçu par e-mail</label>
        <input #validationCode id="validation-code" required minlength="64" maxlength="64" pattern="[a-f0-9]{64}"
          autocomplete="one-time-code" spellcheck="false" />
        <button [disabled]="busy()">Valider l’adresse</button>
      </form>
    </section>

    <section class="account-section" aria-labelledby="totp">
      <h3 id="totp">Authentification à deux facteurs</h3>
      @if (enrollment()) {
        <p>Dans votre application d’authentification, ajoutez un compte de type TOTP et saisissez cette clé.</p>
        <code class="secret">{{ enrollmentKey() }}</code>
        <form (submit)="confirmTotp($event, totpCode)">
          <label for="enrollment-code">Code de l’application</label>
          <input #totpCode id="enrollment-code" required inputmode="numeric" pattern="[0-9]{6}" maxlength="6"
            autocomplete="one-time-code" />
          <button [disabled]="busy()">Activer la 2FA</button>
          <button class="secondary" type="button" [disabled]="busy()" (click)="cancelTotp()">Annuler</button>
        </form>
      } @else {
        <form (submit)="startTotp($event, currentPassword)">
          <label for="totp-password">Mot de passe actuel</label>
          <input #currentPassword id="totp-password" type="password" required maxlength="128"
            autocomplete="current-password" />
          <button [disabled]="busy()">Configurer la 2FA</button>
        </form>
      }
    </section>

    <section class="account-section" aria-labelledby="api-keys">
      <h3 id="api-keys">Clés API</h3>
      <p>Les clés permettent de lire vos projets. Validez votre adresse e-mail avant d’en créer une.</p>
      <div class="actions">
        <button type="button" [disabled]="busy()" (click)="createKey()">Créer une clé</button>
        <button class="secondary" type="button" [disabled]="busy()" (click)="loadKeys()">Afficher les clés</button>
      </div>
      @if (createdKey(); as newKey) {
        <p>Copiez cette clé maintenant. Elle n’est affichée qu’après sa création.</p>
        <code class="secret">{{ newKey.key }}</code>
        <div class="actions">
          <button class="secondary" type="button" [disabled]="busy()" (click)="hideKey()">Masquer la clé</button>
        </div>
      }
      @if (keys(); as existingKeys) {
        <ul>
          @for (key of existingKeys; track key.uuid) {
            <li>
              <code>{{ key.uuid }}</code>
              <span>Expire le {{ key.expiresAt | date:'dd/MM/yyyy' }}</span>
              <button class="secondary" type="button" [disabled]="busy()" (click)="revokeKey(key.uuid)">Révoquer</button>
            </li>
          } @empty {
            <li>Aucune clé active.</li>
          }
        </ul>
      }
    </section>
    @if (busy()) { <p role="status">Chargement…</p> }
    @if (notice()) { <p role="status">{{ notice() }}</p> }
    @if (error()) { <p role="alert">{{ error() }}</p> }
  `,
})
export class IamSettings {
  private readonly rest = inject(RestApi);
  readonly totpActivated = output<void>();

  protected readonly busy = signal(false);
  protected readonly notice = signal('');
  protected readonly error = signal('');
  protected readonly enrollment = signal<TotpEnrollment | null>(null);
  protected readonly createdKey = signal<CreatedApiKey | null>(null);
  protected readonly keys = signal<ApiKeySummary[] | null>(null);
  protected readonly enrollmentKey = computed(() => {
    const pending = this.enrollment();
    return pending ? new URL(pending.uri).searchParams.get('secret') : null;
  });

  protected requestValidation() {
    return this.run(async () => {
      await firstValueFrom(this.rest.requestValidation());
      this.notice.set('Demande envoyée. Consultez votre boîte e-mail.');
    });
  }

  protected validate(event: Event, input: HTMLInputElement) {
    event.preventDefault();
    return this.run(async () => {
      await firstValueFrom(this.rest.validateAccount(input.value));
      input.value = '';
      this.notice.set('Adresse validée.');
    }, 'Le code de validation est invalide ou a expiré.');
  }

  protected startTotp(event: Event, input: HTMLInputElement) {
    event.preventDefault();
    return this.run(async () => {
      const password = input.value;
      input.value = '';
      this.enrollment.set(await firstValueFrom(this.rest.startTotp(password)));
    }, 'Mot de passe incorrect ou 2FA déjà active.');
  }

  protected confirmTotp(event: Event, input: HTMLInputElement) {
    event.preventDefault();
    const pending = this.enrollment();
    if (!pending) return;
    return this.run(async () => {
      await firstValueFrom(this.rest.confirmTotp(pending.enrollment, input.value));
      this.cancelTotp();
      this.totpActivated.emit();
    }, 'Code 2FA invalide ou configuration expirée.');
  }

  protected cancelTotp() {
    this.enrollment.set(null);
    this.error.set('');
  }

  protected loadKeys() {
    return this.run(async () => this.keys.set(await firstValueFrom(this.rest.apiKeys())));
  }

  protected createKey() {
    return this.run(async () => {
      this.createdKey.set(await firstValueFrom(this.rest.createApiKey()));
      this.keys.set(await firstValueFrom(this.rest.apiKeys()));
      this.notice.set('Clé créée.');
    });
  }

  protected hideKey() {
    this.createdKey.set(null);
  }

  protected revokeKey(id: string) {
    return this.run(async () => {
      await firstValueFrom(this.rest.revokeApiKey(id));
      this.keys.update((keys) => keys?.filter(({ uuid }) => uuid !== id) ?? null);
      if (this.createdKey()?.id === id) this.hideKey();
      this.notice.set('Clé révoquée.');
    });
  }

  private async run(action: () => Promise<void>, invalid = 'La demande a échoué. Réessayez.') {
    if (this.busy()) return;
    this.busy.set(true);
    this.notice.set('');
    this.error.set('');
    try {
      await action();
    } catch (error) {
      const status = error instanceof HttpErrorResponse ? error.status : undefined;
      const messages: Record<number, string> = {
        400: invalid,
        401: invalid,
        403: 'Validez votre adresse e-mail avant de créer une clé API.',
        429: 'Trop de tentatives. Réessayez dans une minute.',
        503: 'Le service demandé est indisponible.',
      };
      this.error.set(messages[status ?? 0] ?? invalid);
    } finally {
      this.busy.set(false);
    }
  }
}
