import { Injectable, effect, signal } from '@angular/core';
import { LocalizedText } from '../models/content';
import { Lang, MESSAGES, MessageKey } from './messages';

/** Ključ pod kojim se izabrani jezik pamti na uređaju. */
export const KLJUC_JEZIKA = 'probus.jezik';

/** Jezici pregledača za koje se prikazuje srpski (srpski, hrvatski, bosanski, crnogorski). */
const SRODNI_JEZICI = ['sr', 'hr', 'bs', 'sh', 'cnr'];

/**
 * Bira početni jezik: prvo jezik koji je korisnik ranije izabrao,
 * a ako ga nema, prvi jezik pregledača (srodni jezici dobijaju srpski, ostali engleski).
 */
export function detectLanguage(stored: string | null, browserLanguages: readonly string[]): Lang {
  if (stored === 'sr' || stored === 'en') {
    return stored;
  }
  const first = browserLanguages[0]?.toLowerCase().split('-')[0];
  if (first === undefined) {
    return 'sr';
  }
  return SRODNI_JEZICI.includes(first) ? 'sr' : 'en';
}

/** Čita sačuvan jezik; ako pregledač ne dozvoljava pristup memoriji, vraća `null`. */
function readStored(): string | null {
  try {
    return localStorage.getItem(KLJUC_JEZIKA);
  } catch {
    return null;
  }
}

/**
 * Jezik aplikacije (FZ-10): srpski ili engleski, menja se odmah, bez ponovnog učitavanja.
 * Izbor se pamti na uređaju. Tekstovi interfejsa su u `messages.ts`,
 * a sadržaj (mesta, ture) već ima oba jezika u JSON datotekama.
 */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  /** Trenutni jezik. */
  readonly lang = signal<Lang>(
    detectLanguage(readStored(), typeof navigator === 'undefined' ? [] : navigator.languages),
  );

  constructor() {
    // Jezik stranice (za čitače ekrana i pretraživače), naslov kartice i pamćenje izbora
    effect(() => {
      const lang = this.lang();
      document.documentElement.lang = lang;
      document.title = MESSAGES[lang].appTitle;
      try {
        localStorage.setItem(KLJUC_JEZIKA, lang);
      } catch {
        // Bez memorije izbor važi samo dok je stranica otvorena
      }
    });
  }

  /** Menja jezik aplikacije. */
  setLang(lang: Lang): void {
    this.lang.set(lang);
  }

  /**
   * Vraća tekst interfejsa na trenutnom jeziku.
   * `params` zamenjuje oznake u tekstu, npr. `{ n: 2 }` menja `{n}` sa 2.
   */
  t(key: MessageKey, params?: Record<string, string | number>): string {
    let text = MESSAGES[this.lang()][key];
    for (const [name, value] of Object.entries(params ?? {})) {
      text = text.replace(`{${name}}`, String(value));
    }
    return text;
  }

  /** Vraća sadržaj na trenutnom jeziku; ako prevod nedostaje, prikazuje srpski. */
  text(value: LocalizedText | undefined): string {
    if (!value) {
      return '';
    }
    return value[this.lang()] || value.sr;
  }
}
