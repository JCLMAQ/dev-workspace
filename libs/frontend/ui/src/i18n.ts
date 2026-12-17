import { computed, DOCUMENT, inject, Injectable, signal } from '@angular/core';
import de from './translations/de.json';
import en from './translations/en.json';
import fr from './translations/fr.json';
import nl from './translations/nl.json';

export type MessageKey = keyof typeof fr;

export const languages = {
  fr: { name: 'Français', flag: 'fr', locale: 'fr' },
  en: { name: 'English', flag: 'gb', locale: 'en-GB' },
  de: { name: 'Deutsch', flag: 'de', locale: 'de' },
  nl: { name: 'Nederlands', flag: 'nl', locale: 'nl' },
} as const;

export type Language = keyof typeof languages;

const catalogs = { fr, en, de, nl } satisfies Record<Language, Record<MessageKey, string>>;
const storageKey = 'workspace.language';

@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly document = inject(DOCUMENT);
  private readonly selectedLanguage = signal(this.loadLanguage());
  readonly language = this.selectedLanguage.asReadonly();
  private readonly dateFormat = computed(() => new Intl.DateTimeFormat(
    languages[this.language()].locale, { day: '2-digit', month: '2-digit', year: 'numeric' },
  ));

  constructor() {
    this.document.documentElement.lang = this.language();
  }

  select(language: Language) {
    this.selectedLanguage.set(language);
    this.document.documentElement.lang = language;
    try {
      this.document.defaultView?.localStorage.setItem(storageKey, language);
    } catch {
      // The preference still applies for this session.
    }
  }

  text(key: MessageKey | '', params: Record<string, string | number> = {}): string {
    if (!key) return '';
    return catalogs[this.language()][key].replace(/\{(\w+)\}/g, (placeholder, name: string) =>
      String(params[name] ?? placeholder),
    );
  }

  date(value: string) {
    return this.dateFormat().format(new Date(value));
  }

  private loadLanguage(): Language {
    try {
      const saved = this.document.defaultView?.localStorage.getItem(storageKey);
      if (saved && Object.hasOwn(languages, saved)) return saved as Language;
    } catch {
      // Storage can be unavailable.
    }
    return 'fr';
  }
}
