import { Lang } from '../i18n/messages';
import { Tour } from '../models/content';

/**
 * Reč „stanica" u pravom obliku uz broj:
 * 1 stanica, 2–4 stanice, 5 i više stanica (ali 11–14 stanica, a 21 stanica).
 * Na engleskom: 1 stop, 2 stops.
 */
export function stopsLabel(count: number, lang: Lang = 'sr'): string {
  if (lang === 'en') {
    return count === 1 ? '1 stop' : `${count} stops`;
  }
  const lastTwo = count % 100;
  const last = count % 10;
  if (last === 1 && lastTwo !== 11) {
    return `${count} stanica`;
  }
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) {
    return `${count} stanice`;
  }
  return `${count} stanica`;
}

/** Trajanje u minutima kao „25 min" ili „1 h 30 min". */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) {
    return `${rest} min`;
  }
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

/** Dužina u kilometrima: na srpskom sa decimalnim zarezom („0,4 km”), na engleskom sa tačkom. */
export function formatDistance(km: number, lang: Lang = 'sr'): string {
  return lang === 'en' ? `${km} km` : `${String(km).replace('.', ',')} km`;
}

/** Kratak opis ture za listu: „25 min · 0,4 km · 2 stanice". */
export function tourMeta(tour: Tour, lang: Lang = 'sr'): string {
  return [
    formatDuration(tour.durationMin),
    formatDistance(tour.distanceKm, lang),
    stopsLabel(tour.poiIds.length, lang),
  ].join(' · ');
}

/** Rimski broj za novčić ture (1–39 je dovoljno za broj stanica). */
export function toRoman(value: number): string {
  const parts: [number, string][] = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let rest = value;
  let result = '';
  for (const [amount, letters] of parts) {
    while (rest >= amount) {
      result += letters;
      rest -= amount;
    }
  }
  return result;
}
