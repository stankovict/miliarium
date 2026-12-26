import { Tour } from '../models/content';

/**
 * Reč „stanica" u pravom obliku uz broj:
 * 1 stanica, 2–4 stanice, 5 i više stanica (ali 11–14 stanica, a 21 stanica).
 */
export function stopsLabel(count: number): string {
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

/** Dužina u kilometrima sa decimalnim zarezom, kako se piše na srpskom: „0,4 km". */
export function formatDistance(km: number): string {
  return `${String(km).replace('.', ',')} km`;
}

/** Kratak opis ture za listu: „25 min · 0,4 km · 2 stanice". */
export function tourMeta(tour: Tour): string {
  return [
    formatDuration(tour.durationMin),
    formatDistance(tour.distanceKm),
    stopsLabel(tour.poiIds.length),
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
