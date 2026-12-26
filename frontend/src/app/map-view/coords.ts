import { Lang } from '../i18n/messages';

/**
 * Pretvara decimalni stepen u stepene, minute i sekunde, npr. 44.9764 → 44°58′35″.
 * Sekunde se zaokružuju; 60″ prelazi u sledeći minut.
 */
export function toDms(value: number): string {
  const abs = Math.abs(value);
  let degrees = Math.floor(abs);
  let minutes = Math.floor((abs - degrees) * 60);
  let seconds = Math.round(((abs - degrees) * 60 - minutes) * 60);

  if (seconds === 60) {
    seconds = 0;
    minutes++;
  }
  if (minutes === 60) {
    minutes = 0;
    degrees++;
  }

  const pad = (n: number) => String(n).padStart(2, '0');
  return `${degrees}°${pad(minutes)}′${pad(seconds)}″`;
}

/**
 * Formatira tačku kao u srpskoj kartografiji:
 * „44°58′35″ SGŠ · 19°36′44″ IGD” (severne geografske širine, istočne geografske dužine).
 * Na engleskom: „44°58′35″ N · 19°36′44″ E”.
 */
export function formatLatLng(lat: number, lng: number, lang: Lang = 'sr'): string {
  const [north, south, east, west] =
    lang === 'en' ? ['N', 'S', 'E', 'W'] : ['SGŠ', 'JGŠ', 'IGD', 'ZGD'];
  const latLabel = lat >= 0 ? north : south;
  const lngLabel = lng >= 0 ? east : west;
  return `${toDms(lat)} ${latLabel} · ${toDms(lng)} ${lngLabel}`;
}
