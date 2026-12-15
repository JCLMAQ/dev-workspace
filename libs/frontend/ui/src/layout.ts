import { ChangeDetectionStrategy, Component, DOCUMENT, ElementRef, inject, linkedSignal, signal, viewChild } from '@angular/core';

@Component({
  selector: 'workspace-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './layout.html',
  styleUrl: './layout.css',
  host: {
    '[attr.data-menu]': 'menu()',
    '[class.dark]': 'dark()',
    '(window:resize)': 'updateViewport()',
    '(keydown.escape)': 'dismissMenu()',
  },
})
export class Layout {
  private readonly toggle = viewChild.required<ElementRef<HTMLButtonElement>>('menuButton');
  private readonly viewport = inject(DOCUMENT).defaultView?.matchMedia?.('(max-width: 800px)');
  protected readonly mobile = signal(this.viewport?.matches ?? false);
  protected readonly menu = linkedSignal<'open' | 'compact' | 'closed'>(
    () => this.mobile() ? 'closed' : 'open',
  );
  protected readonly dark = signal(false);

  protected updateViewport() {
    this.mobile.set(this.viewport?.matches ?? false);
  }

  protected toggleMenu() {
    this.menu.update((state) => {
      if (state === 'closed') return 'open';
      return state === 'open' && !this.mobile() ? 'compact' : 'closed';
    });
  }

  dismissMenu() {
    if (this.mobile() && this.menu() === 'open') {
      this.menu.set('closed');
      this.toggle().nativeElement.focus();
    }
  }

}
