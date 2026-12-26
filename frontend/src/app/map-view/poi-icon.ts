import * as L from 'leaflet';
import { Category } from '../models/content';

/**
 * Putanje ikona kategorija, nacrtane u polju 24 × 24.
 * Ključ je vrednost polja `icon` iz `categories.json`.
 */
const ICON_PATHS: Record<string, string> = {
  // Antički stubovi: krov, tri stuba, postolje
  columns:
    'M12 3 3 7.5V9h18V7.5L12 3ZM5 10.5h2.5v7H5v-7Zm5.75 0h2.5v7h-2.5v-7Zm5.75 0H19v7h-2.5v-7ZM3 19h18v2H3v-2Z',
  // Slika u ramu: planine i sunce
  museum:
    'M3 4h18v16H3V4Zm2 2v10.5l4-4.5 3 3.5 2.5-3 4.5 4V6H5Zm3.5 1.5a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5Z',
  // Drvo: krošnja i stablo
  tree: 'M12 2c-3.3 0-6 2.7-6 6 0 1.2.4 2.4 1 3.3A4.5 4.5 0 0 0 9 19h2v3h2v-3h2a4.5 4.5 0 0 0 2-7.7c.6-.9 1-2.1 1-3.3 0-3.3-2.7-6-6-6Z',
  // Viljuška i nož
  utensils:
    'M6 2v7c0 1.1.9 2 2 2v11h2V11c1.1 0 2-.9 2-2V2h-1.5v6h-1V2h-1v6h-1V2H6Zm10.5 0C15 2 14 4 14 7v6h2.5v9h2V2h-2Z',
  // Krevet
  bed: 'M3 6v14h2v-3h14v3h2v-7a3 3 0 0 0-3-3h-7v5H5V6H3Zm4.5 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  // Slovo „i” u krugu
  info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1.25 5h2.5v2.5h-2.5V7Zm0 4h2.5v6h-2.5v-6Z',
};

/** Boja i ikona za mesto čija kategorija ne postoji u `categories.json`. */
const FALLBACK_COLOR = '#546e7a';
const FALLBACK_ICON = 'info';

/**
 * Pravi Leaflet ikonu markera: „čioda” u boji kategorije sa belom ikonom kategorije (FZ-02).
 * Ako kategorija nije pronađena ili nema poznatu ikonu, koristi sivu boju i ikonu „info”.
 */
export function createPoiIcon(category: Category | undefined): L.DivIcon {
  const color = category?.color ?? FALLBACK_COLOR;
  const iconPath = ICON_PATHS[category?.icon ?? FALLBACK_ICON] ?? ICON_PATHS[FALLBACK_ICON];

  const html =
    `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="46" viewBox="0 0 36 46">` +
    `<path d="M18 1C8.6 1 1 8.6 1 18c0 12.4 17 27 17 27s17-14.6 17-27C35 8.6 27.4 1 18 1Z" ` +
    `fill="${color}" stroke="#ffffff" stroke-width="2"/>` +
    `<g transform="translate(9 9) scale(0.75)"><path d="${iconPath}" fill="#ffffff"/></g>` +
    `</svg>`;

  return L.divIcon({
    html,
    className: 'poi-marker',
    iconSize: [36, 46],
    // Vrh čiode je tačka na mapi
    iconAnchor: [18, 45],
  });
}
