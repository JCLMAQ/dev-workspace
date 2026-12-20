import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { ChangeDetectionStrategy, Component, computed, DOCUMENT, ElementRef, inject, input, linkedSignal, output, signal, viewChild } from '@angular/core';
import type { ThemeColor } from '@workspace/shared-types';
import { I18n, languages, type Language } from './i18n';

const themeModes = {
  light: { icon: 'light_mode', next: 'dark' },
  dark: { icon: 'dark_mode', next: 'system' },
  system: { icon: 'desktop_windows', next: 'light' },
} as const;

type ThemeMode = keyof typeof themeModes;
const themeStorageKey = 'theme.lightDark';

const colorThemes = [
  { id: 'blue', preview: '#1976D2' },
  { id: 'green', preview: '#00796B' },
  { id: 'orange', preview: '#E65100' },
  { id: 'purple', preview: '#6200EE' },
  { id: 'red', preview: '#C2185B' },
] as const satisfies readonly { id: ThemeColor; preview: string }[];

const colorStorageKey = 'theme.color';

@Component({
  selector: 'workspace-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, MatMenuModule, MatSidenavModule, MatToolbarModule],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
  host: {
    '[attr.data-menu]': 'menu()',
    '[attr.data-theme]': 'themeMode()',
    '[attr.data-theme-color]': 'themeColor()',
    '(window:resize)': 'updateViewport()',
    '(keydown.escape)': 'dismissMenu()',
  },
})
export class Layout {
  protected readonly i18n = inject(I18n);
  protected readonly languages = languages;
  protected readonly languageOptions = Object.keys(languages) as Language[];
  private readonly toggle = viewChild.required<unknown, ElementRef<HTMLButtonElement>>('menuButton', { read: ElementRef });
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly viewport = this.window?.matchMedia?.('(max-width: 800px)');
  protected readonly mobile = signal(this.viewport?.matches ?? false);
  protected readonly menu = linkedSignal<'open' | 'compact' | 'closed'>(
    () => this.mobile() ? 'closed' : 'open',
  );
  private readonly savedMode = this.readPreference(themeStorageKey);
  private readonly savedColor = this.readPreference(colorStorageKey);
  protected readonly themeMode = signal<ThemeMode>(
    this.savedMode === 'light' || this.savedMode === 'dark' ? this.savedMode : 'system',
  );
  readonly accountThemeColor = input<ThemeColor | null>(null);
  readonly savingThemeColor = input(false);
  readonly themeColorSelected = output<ThemeColor>();
  readonly authenticated = input(false);
  readonly logoutDisabled = input(false);
  readonly logoutRequested = output<void>();
  readonly loginRequested = output<void>();
  private readonly guestThemeColor = signal<ThemeColor>(
    colorThemes.find((theme) => theme.id === this.savedColor)?.id ?? colorThemes[0].id,
  );
  protected readonly themeColor = computed(() => this.accountThemeColor() ?? this.guestThemeColor());
  protected readonly themeModes = themeModes;
  protected readonly colorThemes = colorThemes;

  private readPreference(key: string) {
    try {
      return this.window?.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private savePreference(key: string, value: string) {
    try {
      this.window?.localStorage.setItem(key, value);
    } catch {
      // The preference still applies for this session.
    }
  }

  protected cycleTheme() {
    const next = themeModes[this.themeMode()].next;
    this.themeMode.set(next);
    this.savePreference(themeStorageKey, next);
  }

  protected selectThemeColor(color: ThemeColor) {
    if (this.accountThemeColor() !== null) {
      this.themeColorSelected.emit(color);
      return;
    }

    this.guestThemeColor.set(color);
    this.savePreference(colorStorageKey, color);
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
