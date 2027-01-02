import { MatDividerModule } from '@angular/material/divider';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { I18n } from '@workspace/frontend-ui/i18n';
import { IamSettingsStore } from './iam-settings.store';
import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';

@Component({
  providers: [IamSettingsStore],
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, MatProgressBarModule, MatListModule, MatDividerModule],
  selector: 'workspace-iam-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>{{ i18n.text('security') }}</h2>

    <mat-divider />
    <section class="account-section" aria-labelledby="email-validation">
      <h3 id="email-validation">{{ i18n.text('emailValidation') }}</h3>
      <button matButton="outlined" type="button" [disabled]="store.busy()" (click)="store.requestValidation()">{{ i18n.text('sendCode') }}</button>
      <form (submit)="validate($event, validationCode)">
        <mat-form-field appearance="outline" subscriptSizing="dynamic">
          <mat-label>{{ i18n.text('mailCode') }}</mat-label>
          <input matInput #validationCode id="validation-code" required minlength="64" maxlength="64" pattern="[a-f0-9]{64}"
            autocomplete="one-time-code" spellcheck="false" />
        </mat-form-field>
        <button matButton="filled" [disabled]="store.busy()">{{ i18n.text('validateAddress') }}</button>
      </form>
    </section>

    <mat-divider />
    <section class="account-section" aria-labelledby="totp">
      <h3 id="totp">{{ i18n.text('twoFactor') }}</h3>
      @if (store.enrollment()) {
        <p>{{ i18n.text('enrollmentInstructions') }}</p>
        <code class="secret">{{ store.enrollmentKey() }}</code>
        <form (submit)="confirmTotp($event, totpCode)">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ i18n.text('appCode') }}</mat-label>
            <input matInput #totpCode id="enrollment-code" required inputmode="numeric" pattern="[0-9]{6}" maxlength="6"
              autocomplete="one-time-code" />
          </mat-form-field>
          <button matButton="filled" [disabled]="store.busy()">{{ i18n.text('enable2fa') }}</button>
          <button matButton="outlined" type="button" [disabled]="store.busy()" (click)="store.cancelTotp()">{{ i18n.text('cancel') }}</button>
        </form>
      } @else {
        <form (submit)="startTotp($event, currentPassword)">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ i18n.text('currentPassword') }}</mat-label>
            <input matInput #currentPassword id="totp-password" type="password" required maxlength="128"
              autocomplete="current-password" />
          </mat-form-field>
          <button matButton="filled" [disabled]="store.busy()">{{ i18n.text('setup2fa') }}</button>
        </form>
      }
    </section>

    <mat-divider />
    <section class="account-section" aria-labelledby="api-keys">
      <h3 id="api-keys">{{ i18n.text('apiKeys') }}</h3>
      <p>{{ i18n.text('apiKeyInstructions') }}</p>
      <div class="actions">
        <button matButton="filled" type="button" [disabled]="store.busy()" (click)="store.createKey()">{{ i18n.text('createKey') }}</button>
        <button matButton="outlined" type="button" [disabled]="store.busy()" (click)="store.loadKeys()">{{ i18n.text('showKeys') }}</button>
      </div>
      @if (store.createdKey(); as newKey) {
        <p>{{ i18n.text('copyKey') }}</p>
        <code class="secret">{{ newKey.key }}</code>
        <div class="actions">
          <button matButton="outlined" type="button" [disabled]="store.busy()" (click)="store.hideKey()">{{ i18n.text('hideKey') }}</button>
        </div>
      }
      @if (store.keys(); as existingKeys) {
        <mat-list>
          @for (key of existingKeys; track key.uuid) {
            <mat-list-item>
              <code matListItemTitle>{{ key.uuid }}</code>
              <span matListItemLine>{{ i18n.text('expires', { date: i18n.date(key.expiresAt) }) }}</span>
              <button matButton="outlined" matListItemMeta type="button" [disabled]="store.busy()" (click)="store.revokeKey(key.uuid)">{{ i18n.text('revoke') }}</button>
            </mat-list-item>
          } @empty {
            <mat-list-item>{{ i18n.text('noKeys') }}</mat-list-item>
          }
        </mat-list>
      }
    </section>
    @if (store.busy()) { <mat-progress-bar mode="indeterminate" [attr.aria-label]="i18n.text('loading')" /> }
    @if (store.notice()) { <p role="status">{{ i18n.text(store.notice()) }}</p> }
    @if (store.error()) { <p role="alert">{{ i18n.text(store.error()) }}</p> }
  `,
})
export class IamSettings {
  protected readonly i18n = inject(I18n);
  protected readonly store = inject(IamSettingsStore);
  readonly totpActivated = output<void>();

  protected async validate(event: Event, input: HTMLInputElement) {
    event.preventDefault();
    if (await this.store.validate(input.value)) input.value = '';
  }

  protected startTotp(event: Event, input: HTMLInputElement) {
    event.preventDefault();
    const password = input.value;
    input.value = '';
    return this.store.startTotp(password);
  }

  protected async confirmTotp(event: Event, input: HTMLInputElement) {
    event.preventDefault();
    if (await this.store.confirmTotp(input.value)) this.totpActivated.emit();
  }
}
