import { ChangeDetectionStrategy, Component, DOCUMENT, ElementRef, inject, linkedSignal, signal, viewChild } from '@angular/core';

const themeModes = {
  light: { label: 'Jour', icon: '☀', next: 'dark' },
  dark: { label: 'Nuit', icon: '☾', next: 'system' },
  system: { label: 'Ordi', next: 'light' },
} as const;

type ThemeMode = keyof typeof themeModes;
const themeStorageKey = 'theme.lightDark';

@Component({
  selector: 'workspace-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './layout.html',
  styleUrl: './layout.css',
  host: {
    '[attr.data-menu]': 'menu()',
    '[attr.data-theme]': 'themeMode()',
    '(window:resize)': 'updateViewport()',
    '(keydown.escape)': 'dismissMenu()',
  },
})
export class Layout {
  private readonly toggle = viewChild.required<ElementRef<HTMLButtonElement>>('menuButton');
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly viewport = this.window?.matchMedia?.('(max-width: 800px)');
  protected readonly mobile = signal(this.viewport?.matches ?? false);
  protected readonly menu = linkedSignal<'open' | 'compact' | 'closed'>(
    () => this.mobile() ? 'closed' : 'open',
  );
  protected readonly themeMode = signal<ThemeMode>(this.readThemeMode());
  protected readonly themeModes = themeModes;

  private readThemeMode(): ThemeMode {
    try {
      const saved = this.window?.localStorage.getItem(themeStorageKey);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // Storage may be unavailable in the browser.
    }
    return 'system';
  }

  protected cycleTheme() {
    const next = themeModes[this.themeMode()].next;
    this.themeMode.set(next);
    try {
      this.window?.localStorage.setItem(themeStorageKey, next);
    } catch {
      // The selected mode still applies for this session.
    }
  }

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
