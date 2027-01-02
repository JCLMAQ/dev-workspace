import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { I18n } from '@workspace/frontend-ui/i18n';
import { IamAccessStore } from './store/iam-access-store';
import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';

@Component({
  providers: [IamAccessStore],
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, MatProgressBarModule],
  selector: 'workspace-iam-access',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './iam-access.html',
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
