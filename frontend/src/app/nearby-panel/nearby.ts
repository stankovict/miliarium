import { Lang } from '../i18n/messages';
import { Poi } from '../models/content';

/** Tačka na Zemlji (WGS84). */
export interface LatLng {
  lat: number;
  lng: number;
}

/** Mesto i njegova udaljenost od korisnika u metrima (`undefined` kada lokacija nije poznata). */
export interface NearbyItem {
  poi: Poi;
  meters: number | undefined;
}

/** Poluprečnik Zemlje u metrima. */
const POLUPRECNIK_ZEMLJE = 6371000;

/** Udaljenost između dve tačke u metrima, vazdušnom linijom (Haversinova formula). */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * POLUPRECNIK_ZEMLJE * Math.asin(Math.sqrt(h));
}

/**
 * Pravi listu mesta za „U blizini” (FZ-13): sa poznatom lokacijom poređana od najbližeg,
 * a bez nje po nazivu na jeziku interfejsa (SK-03, tok 3a).
 */
export function nearbyList(
  pois: readonly Poi[],
  origin: LatLng | undefined,
  lang: Lang,
): NearbyItem[] {
  const items = pois.map((poi) => ({
    poi,
    meters: origin ? distanceMeters(origin, poi) : undefined,
  }));
  if (origin) {
    return items.sort((a, b) => (a.meters ?? 0) - (b.meters ?? 0));
  }
  const name = (p: Poi) => p.name[lang] || p.name.sr;
  return items.sort((a, b) => name(a.poi).localeCompare(name(b.poi), lang));
}

/**
 * Udaljenost za prikaz: do kilometra u metrima zaokruženo na 10 („350 m”),
 * a preko toga u kilometrima sa jednom decimalom („1,2 km”, na engleskom „1.2 km”).
 */
export function formatMeters(meters: number, lang: Lang): string {
  if (meters < 1000) {
    return `${Math.max(10, Math.round(meters / 10) * 10)} m`;
  }
  const km = (Math.round(meters / 100) / 10).toFixed(1);
  return `${lang === 'en' ? km : km.replace('.', ',')} km`;
}
