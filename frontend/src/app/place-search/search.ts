import { Lang } from '../i18n/messages';
import { Poi } from '../models/content';

/**
 * Svodi tekst na oblik za poređenje: mala slova, bez kvačica i akcenata
 * (č, ć → c; š → s; ž → z; đ → d), bez razmaka na krajevima.
 */
export function normalize(text: string): string {
  return text
    .toLocaleLowerCase('sr')
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Vraća mesta čiji naziv sadrži uneti tekst (FZ-05, SK-01 tok 2a).
 * Poređenje ne razlikuje velika i mala slova ni slova sa kvačicama.
 * Prvo idu mesta čiji naziv počinje traženim tekstom, pa ostala, svaka grupa po abecedi.
 * Prazan upit ne vraća ništa.
 */
export function searchPois(pois: readonly Poi[], query: string, lang: Lang = 'sr'): Poi[] {
  const q = normalize(query);
  if (!q) {
    return [];
  }

  const matches = pois
    // Traži se u nazivu na jeziku koji korisnik vidi
    .map((poi) => ({ poi, name: normalize(poi.name[lang] || poi.name.sr) }))
    .filter((m) => m.name.includes(q));

  return matches
    .sort((a, b) => {
      const aStarts = a.name.startsWith(q) ? 0 : 1;
      const bStarts = b.name.startsWith(q) ? 0 : 1;
      return aStarts - bStarts || a.name.localeCompare(b.name, 'sr');
    })
    .map((m) => m.poi);
}
