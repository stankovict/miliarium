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
const FALLBACK_COLOR = '#6f675b';
const FALLBACK_ICON = 'info';

/** Veličina markera u pikselima: kockica mozaika okrenuta na ugao. */
const SIZE = 34;

/** Dodatni podaci za marker. */
export interface PoiIconOptions {
  /** Naziv mesta, prikazuje se kao natpis pored markera. */
  label: string;
  /** Redni broj markera; određuje kada marker „izranja” pri učitavanju. */
  index: number;
}

/** Menja znakove koji imaju posebno značenje u HTML-u, da naziv mesta ne može da ubaci kod. */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Pravi Leaflet ikonu markera (FZ-02): teseru, kockicu mozaika okrenutu na ugao,
 * u boji kategorije i sa belom ikonom kategorije, uz natpis sa nazivom mesta.
 * Ako kategorija nije pronađena ili nema poznatu ikonu, koristi boju kamena i ikonu „info”.
 */
export function createPoiIcon(category: Category | undefined, options: PoiIconOptions): L.DivIcon {
  const color = category?.color ?? FALLBACK_COLOR;
  const iconPath = ICON_PATHS[category?.icon ?? FALLBACK_ICON] ?? ICON_PATHS[FALLBACK_ICON];

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 34 34" aria-hidden="true">` +
    `<path d="M17 1.5 32.5 17 17 32.5 1.5 17Z" fill="${color}" stroke="#eee7d7" stroke-width="2"/>` +
    `<path d="M17 5.5 28.5 17 17 28.5 5.5 17Z" fill="none" stroke="#eee7d7" stroke-opacity="0.35" stroke-width="0.75"/>` +
    `<g transform="translate(10 10) scale(0.5833)"><path d="${iconPath}" fill="#ffffff"/></g>` +
    `</svg>`;

  const html =
    `<span class="tessera" style="--i: ${options.index}">${svg}</span>` +
    `<span class="poi-label">${escapeHtml(options.label)}</span>`;

  return L.divIcon({
    html,
    className: 'poi-marker',
    iconSize: [SIZE, SIZE],
    // Središte tesere je tačka na mapi
    iconAnchor: [SIZE / 2, SIZE / 2],
  });
}
