import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { I18n } from '@workspace/frontend-ui/i18n';
import { IamAccessStore } from './iam-access.store';
import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';

@Component({
  providers: [IamAccessStore],
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, MatProgressBarModule],
  selector: 'workspace-iam-access',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>{{ title() }}</h2>
    @if (store.mode() === 'login' || store.mode() === 'register') {
      <form (submit)="authenticate($event, email.value, password.value, code.value)">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ i18n.text('email') }}</mat-label>
          <input matInput #email id="auth-email" type="email" required maxlength="254" autocomplete="username" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ i18n.text('password') }}</mat-label>
          <input matInput #password id="auth-password" type="password" required minlength="12" maxlength="128"
            [autocomplete]="store.mode() === 'login' ? 'current-password' : 'new-password'" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" [hidden]="store.mode() !== 'login'">
          <mat-label>{{ i18n.text('optional2fa') }}</mat-label>
          <input matInput #code id="auth-code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6"
            autocomplete="one-time-code" [disabled]="store.mode() !== 'login'" />
        </mat-form-field>
        <button matButton="filled" [disabled]="store.busy()">{{ store.mode() === 'login' ? i18n.text('signIn') : i18n.text('signUp') }}</button>
      </form>
    } @else if (store.mode() === 'forgot') {
      <form (submit)="$event.preventDefault(); store.forgot(email.value)">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ i18n.text('email') }}</mat-label>
          <input matInput #email id="forgot-email" type="email" required maxlength="254" autocomplete="email" />
        </mat-form-field>
        <button matButton="filled" [disabled]="store.busy()">{{ i18n.text('requestRecovery') }}</button>
      </form>
    } @else {
      <form (submit)="$event.preventDefault(); store.submitCode(token.value, password.value)">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ i18n.text('mailCode') }}</mat-label>
          <input matInput #token id="mail-code" required minlength="64" maxlength="64" pattern="[a-f0-9]{64}"
            autocomplete="one-time-code" spellcheck="false" />
        </mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic" [hidden]="store.mode() !== 'reset'">
          <mat-label>{{ i18n.text('newPassword') }}</mat-label>
          <input matInput #password id="reset-password" type="password" minlength="12" maxlength="128"
            autocomplete="new-password" [required]="store.mode() === 'reset'"
            [disabled]="store.mode() !== 'reset'" />
        </mat-form-field>
        <button matButton="filled" [disabled]="store.busy()">{{ store.mode() === 'reset' ? i18n.text('resetPassword') : i18n.text('validateAddress') }}</button>
      </form>
    }
    <div class="actions">
      @if (store.mode() !== 'login') {
        <button matButton="outlined" type="button" [disabled]="store.busy()" (click)="store.show('login')">{{ i18n.text('backToLogin') }}</button>
      }
      @if (store.mode() === 'login') {
        <button matButton="outlined" type="button" [disabled]="store.busy()" (click)="store.show('register')">{{ i18n.text('register') }}</button>
        <button matButton="outlined" type="button" [disabled]="store.busy()" (click)="store.show('forgot')">{{ i18n.text('forgot') }}</button>
      }
      @if (store.mode() === 'forgot' || store.mode() === 'login') {
        <button matButton="outlined" type="button" [disabled]="store.busy()" (click)="store.show('reset')">{{ i18n.text('haveRecoveryCode') }}</button>
      }
      @if (store.mode() === 'login') {
        <button matButton="outlined" type="button" [disabled]="store.busy()" (click)="store.show('validate')">{{ i18n.text('haveValidationCode') }}</button>
      }
    </div>
    @if (store.busy()) { <mat-progress-bar mode="indeterminate" [attr.aria-label]="i18n.text('loading')" /> }
    @if (store.notice()) { <p role="status">{{ i18n.text(store.notice()) }}</p> }
    @if (store.error()) { <p role="alert">{{ i18n.text(store.error()) }}</p> }
  `,
})
export class IamAccess {
  protected readonly i18n = inject(I18n);
  protected readonly store = inject(IamAccessStore);
  readonly authenticated = output<void>();
  protected readonly title = computed(() => this.i18n.text(({
    login: 'login',
    register: 'register',
    forgot: 'forgot',
    reset: 'resetPassword',
    validate: 'validateEmail',
  } as const)[this.store.mode()]));

  protected async authenticate(event: Event, email: string, password: string, code: string) {
    event.preventDefault();
    if (await this.store.authenticate(email, password, code)) this.authenticated.emit();
  }
}
