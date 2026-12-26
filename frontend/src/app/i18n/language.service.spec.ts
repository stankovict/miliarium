import { TestBed } from '@angular/core/testing';
import { KLJUC_JEZIKA, LanguageService, detectLanguage } from './language.service';
import { MESSAGES } from './messages';

describe('detectLanguage', () => {
  it('koristi ranije izabran jezik', () => {
    expect(detectLanguage('en', ['sr-RS'])).toBe('en');
  });

  it('za srpski i srodne jezike pregledača bira srpski', () => {
    expect(detectLanguage(null, ['sr-Latn-RS'])).toBe('sr');
    expect(detectLanguage(null, ['hr'])).toBe('sr');
    expect(detectLanguage(null, ['bs-BA'])).toBe('sr');
  });

  it('za ostale jezike bira engleski', () => {
    expect(detectLanguage(null, ['de-DE', 'sr'])).toBe('en');
  });

  it('bez podataka bira srpski', () => {
    expect(detectLanguage(null, [])).toBe('sr');
  });
});

describe('LanguageService', () => {
  let service: LanguageService;

  beforeEach(() => {
    service = TestBed.inject(LanguageService);
  });

  afterEach(() => {
    localStorage.setItem(KLJUC_JEZIKA, 'sr');
  });

  it('prevodi tekst interfejsa i menja ga sa jezikom', () => {
    expect(service.t('tours')).toBe('Ture');
    service.setLang('en');
    expect(service.t('tours')).toBe('Tours');
  });

  it('zamenjuje oznake u tekstu', () => {
    expect(service.t('stepOf', { n: 2, total: 5 })).toBe('Stanica 2 od 5');
  });

  it('sadržaj bez prevoda prikazuje na srpskom', () => {
    service.setLang('en');
    expect(service.text({ sr: 'Palata', en: '' })).toBe('Palata');
    expect(service.text({ sr: 'Palata', en: 'Palace' })).toBe('Palace');
  });

  it('pamti izbor i menja jezik stranice', () => {
    service.setLang('en');
    TestBed.tick();
    expect(localStorage.getItem(KLJUC_JEZIKA)).toBe('en');
    expect(document.documentElement.lang).toBe('en');
  });

  it('engleski ima prevod za svaki srpski tekst', () => {
    for (const key of Object.keys(MESSAGES.sr) as (keyof typeof MESSAGES.sr)[]) {
      expect(MESSAGES.en[key], key).toBeTruthy();
    }
  });
});
