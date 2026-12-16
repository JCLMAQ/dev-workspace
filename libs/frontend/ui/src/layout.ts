import { ChangeDetectionStrategy, Component, computed, DOCUMENT, ElementRef, inject, input, linkedSignal, output, signal, viewChild } from '@angular/core';
import type { ThemeColor } from '@workspace/shared-types';

const themeModes = {
  light: { label: 'Jour', icon: '☀', next: 'dark' },
  dark: { label: 'Nuit', icon: '☾', next: 'system' },
  system: { label: 'Ordi', next: 'light' },
} as const;

type ThemeMode = keyof typeof themeModes;
const themeStorageKey = 'theme.lightDark';

const colorThemes = [
  { id: 'blue', label: 'Bleu', preview: '#1976D2' },
  { id: 'green', label: 'Vert', preview: '#00796B' },
  { id: 'orange', label: 'Orange', preview: '#E65100' },
  { id: 'purple', label: 'Violet', preview: '#6200EE' },
  { id: 'red', label: 'Rouge', preview: '#C2185B' },
] as const satisfies readonly { id: ThemeColor; label: string; preview: string }[];

const colorStorageKey = 'theme.color';

@Component({
  selector: 'workspace-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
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
  private readonly toggle = viewChild.required<ElementRef<HTMLButtonElement>>('menuButton');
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
  readonly loginAvailable = input(false);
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
