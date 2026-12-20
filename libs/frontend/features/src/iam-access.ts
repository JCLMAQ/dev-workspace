import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { I18n, type MessageKey } from '@workspace/frontend-ui/i18n';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { RestApi } from '@workspace/frontend-data-access/rest/api';

type Mode = 'login' | 'register' | 'forgot' | 'reset' | 'validate';

@Component({
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, MatProgressBarModule],
  selector: 'workspace-iam-access',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>{{ title() }}</h2>
    @if (mode() === 'login' || mode() === 'register') {
      <form (submit)="authenticate($event, email.value, password.value, code.value)">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ i18n.text('email') }}</mat-label>
          <input matInput #email id="auth-email" type="email" required maxlength="254" autocomplete="username" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ i18n.text('password') }}</mat-label>
          <input matInput #password id="auth-password" type="password" required minlength="12" maxlength="128"
            [autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" [hidden]="mode() !== 'login'">
          <mat-label>{{ i18n.text('optional2fa') }}</mat-label>
          <input matInput #code id="auth-code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6"
            autocomplete="one-time-code" [disabled]="mode() !== 'login'" />
        </mat-form-field>
        <button matButton="filled" [disabled]="busy()">{{ mode() === 'login' ? i18n.text('signIn') : i18n.text('signUp') }}</button>
      </form>
    } @else if (mode() === 'forgot') {
      <form (submit)="forgot($event, email.value)">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ i18n.text('email') }}</mat-label>
          <input matInput #email id="forgot-email" type="email" required maxlength="254" autocomplete="email" />
        </mat-form-field>
        <button matButton="filled" [disabled]="busy()">{{ i18n.text('requestRecovery') }}</button>
      </form>
    } @else {
      <form (submit)="submitCode($event, token.value, password.value)">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ i18n.text('mailCode') }}</mat-label>
          <input matInput #token id="mail-code" required minlength="64" maxlength="64" pattern="[a-f0-9]{64}"
            autocomplete="one-time-code" spellcheck="false" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" [hidden]="mode() !== 'reset'">
          <mat-label>{{ i18n.text('newPassword') }}</mat-label>
          <input matInput #password id="reset-password" type="password" minlength="12" maxlength="128"
            autocomplete="new-password" [required]="mode() === 'reset'"
            [disabled]="mode() !== 'reset'" />
        </mat-form-field>
        <button matButton="filled" [disabled]="busy()">{{ mode() === 'reset' ? i18n.text('resetPassword') : i18n.text('validateAddress') }}</button>
      </form>
    }
    <div class="actions">
      @if (mode() !== 'login') {
        <button matButton="outlined" type="button" [disabled]="busy()" (click)="show('login')">{{ i18n.text('backToLogin') }}</button>
      }
      @if (mode() === 'login') {
        <button matButton="outlined" type="button" [disabled]="busy()" (click)="show('register')">{{ i18n.text('register') }}</button>
        <button matButton="outlined" type="button" [disabled]="busy()" (click)="show('forgot')">{{ i18n.text('forgot') }}</button>
      }
      @if (mode() === 'forgot' || mode() === 'login') {
        <button matButton="outlined" type="button" [disabled]="busy()" (click)="show('reset')">{{ i18n.text('haveRecoveryCode') }}</button>
      }
      @if (mode() === 'login') {
        <button matButton="outlined" type="button" [disabled]="busy()" (click)="show('validate')">{{ i18n.text('haveValidationCode') }}</button>
      }
    </div>
    @if (busy()) { <mat-progress-bar mode="indeterminate" [attr.aria-label]="i18n.text('loading')" /> }
    @if (notice()) { <p role="status">{{ i18n.text(notice()) }}</p> }
    @if (error()) { <p role="alert">{{ i18n.text(error()) }}</p> }
  `,
})
export class IamAccess {
  protected readonly i18n = inject(I18n);
  private readonly rest = inject(RestApi);
  readonly authenticated = output<void>();

  protected readonly mode = signal<Mode>('login');
  protected readonly busy = signal(false);
  protected readonly notice = signal<MessageKey | ''>('');
  protected readonly error = signal<MessageKey | ''>('');
  protected readonly title = computed(() => this.i18n.text(({
    login: 'login',
    register: 'register',
    forgot: 'forgot',
    reset: 'resetPassword',
    validate: 'validateEmail',
  } as const)[this.mode()]));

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
      this.notice.set('recoveryRequested');
    });
  }

  protected submitCode(event: Event, token: string, password: string) {
    return this.run(event, async () => {
      if (this.mode() === 'reset') {
        await firstValueFrom(this.rest.resetPassword(token, password));
        this.notice.set('passwordReset');
      } else {
        await firstValueFrom(this.rest.validateAccount(token));
        this.notice.set('addressValidated');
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
      const messages: Partial<Record<number, MessageKey>> = {
        400: this.mode() === 'reset' || this.mode() === 'validate'
          ? 'invalidCode'
          : 'invalidInput',
        401: 'invalidCredentials',
        409: 'accountExists',
        429: 'tooManyAttempts',
        503: 'mailUnavailable',
      };
      this.error.set(messages[status ?? 0] ?? 'requestFailed');
    } finally {
      this.busy.set(false);
    }
  }
}
