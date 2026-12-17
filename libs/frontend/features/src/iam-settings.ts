import { I18n, type MessageKey } from '@workspace/frontend-ui/i18n';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  RestApi, type ApiKeySummary, type CreatedApiKey, type TotpEnrollment,
} from '@workspace/frontend-data-access/rest/api';

@Component({
  selector: 'workspace-iam-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>{{ i18n.text('security') }}</h2>

    <section class="account-section" aria-labelledby="email-validation">
      <h3 id="email-validation">{{ i18n.text('emailValidation') }}</h3>
      <button class="secondary" type="button" [disabled]="busy()" (click)="requestValidation()">{{ i18n.text('sendCode') }}</button>
      <form (submit)="validate($event, validationCode)">
        <label for="validation-code">{{ i18n.text('mailCode') }}</label>
        <input #validationCode id="validation-code" required minlength="64" maxlength="64" pattern="[a-f0-9]{64}"
          autocomplete="one-time-code" spellcheck="false" />
        <button [disabled]="busy()">{{ i18n.text('validateAddress') }}</button>
      </form>
    </section>

    <section class="account-section" aria-labelledby="totp">
      <h3 id="totp">{{ i18n.text('twoFactor') }}</h3>
      @if (enrollment()) {
        <p>{{ i18n.text('enrollmentInstructions') }}</p>
        <code class="secret">{{ enrollmentKey() }}</code>
        <form (submit)="confirmTotp($event, totpCode)">
          <label for="enrollment-code">{{ i18n.text('appCode') }}</label>
          <input #totpCode id="enrollment-code" required inputmode="numeric" pattern="[0-9]{6}" maxlength="6"
            autocomplete="one-time-code" />
          <button [disabled]="busy()">{{ i18n.text('enable2fa') }}</button>
          <button class="secondary" type="button" [disabled]="busy()" (click)="cancelTotp()">{{ i18n.text('cancel') }}</button>
        </form>
      } @else {
        <form (submit)="startTotp($event, currentPassword)">
          <label for="totp-password">{{ i18n.text('currentPassword') }}</label>
          <input #currentPassword id="totp-password" type="password" required maxlength="128"
            autocomplete="current-password" />
          <button [disabled]="busy()">{{ i18n.text('setup2fa') }}</button>
        </form>
      }
    </section>

    <section class="account-section" aria-labelledby="api-keys">
      <h3 id="api-keys">{{ i18n.text('apiKeys') }}</h3>
      <p>{{ i18n.text('apiKeyInstructions') }}</p>
      <div class="actions">
        <button type="button" [disabled]="busy()" (click)="createKey()">{{ i18n.text('createKey') }}</button>
        <button class="secondary" type="button" [disabled]="busy()" (click)="loadKeys()">{{ i18n.text('showKeys') }}</button>
      </div>
      @if (createdKey(); as newKey) {
        <p>{{ i18n.text('copyKey') }}</p>
        <code class="secret">{{ newKey.key }}</code>
        <div class="actions">
          <button class="secondary" type="button" [disabled]="busy()" (click)="hideKey()">{{ i18n.text('hideKey') }}</button>
        </div>
      }
      @if (keys(); as existingKeys) {
        <ul>
          @for (key of existingKeys; track key.uuid) {
            <li>
              <code>{{ key.uuid }}</code>
              <span>{{ i18n.text('expires', { date: i18n.date(key.expiresAt) }) }}</span>
              <button class="secondary" type="button" [disabled]="busy()" (click)="revokeKey(key.uuid)">{{ i18n.text('revoke') }}</button>
            </li>
          } @empty {
            <li>{{ i18n.text('noKeys') }}</li>
          }
        </ul>
      }
    </section>
    @if (busy()) { <p role="status">{{ i18n.text('loading') }}</p> }
    @if (notice()) { <p role="status">{{ i18n.text(notice()) }}</p> }
    @if (error()) { <p role="alert">{{ i18n.text(error()) }}</p> }
  `,
})
export class IamSettings {
  protected readonly i18n = inject(I18n);
  private readonly rest = inject(RestApi);
  readonly totpActivated = output<void>();

  protected readonly busy = signal(false);
  protected readonly notice = signal<MessageKey | ''>('');
  protected readonly error = signal<MessageKey | ''>('');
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
      this.notice.set('validationSent');
    });
  }

  protected validate(event: Event, input: HTMLInputElement) {
    event.preventDefault();
    return this.run(async () => {
      await firstValueFrom(this.rest.validateAccount(input.value));
      input.value = '';
      this.notice.set('addressValidated');
    }, 'invalidValidation');
  }

  protected startTotp(event: Event, input: HTMLInputElement) {
    event.preventDefault();
    return this.run(async () => {
      const password = input.value;
      input.value = '';
      this.enrollment.set(await firstValueFrom(this.rest.startTotp(password)));
    }, 'invalidTotpSetup');
  }

  protected confirmTotp(event: Event, input: HTMLInputElement) {
    event.preventDefault();
    const pending = this.enrollment();
    if (!pending) return;
    return this.run(async () => {
      await firstValueFrom(this.rest.confirmTotp(pending.enrollment, input.value));
      this.cancelTotp();
      this.totpActivated.emit();
    }, 'invalidTotpConfirmation');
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
      this.notice.set('keyCreated');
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
      this.notice.set('keyRevoked');
    });
  }

  private async run(action: () => Promise<void>, invalid: MessageKey = 'requestFailed') {
    if (this.busy()) return;
    this.busy.set(true);
    this.notice.set('');
    this.error.set('');
    try {
      await action();
    } catch (error) {
      const status = error instanceof HttpErrorResponse ? error.status : undefined;
      const messages: Partial<Record<number, MessageKey>> = {
        400: invalid,
        401: invalid,
        403: 'verifyBeforeKey',
        429: 'tooManyAttempts',
        503: 'serviceUnavailable',
      };
      this.error.set(messages[status ?? 0] ?? invalid);
    } finally {
      this.busy.set(false);
    }
  }
}
