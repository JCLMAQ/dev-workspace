import { MatDividerModule } from '@angular/material/divider';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { I18n } from '@workspace/frontend-ui/i18n';
import { IamSettingsStore } from './store/iam-settings-store';
import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';

@Component({
  providers: [IamSettingsStore],
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, MatProgressBarModule, MatListModule, MatDividerModule],
  selector: 'workspace-iam-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './iam-settings.html',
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
