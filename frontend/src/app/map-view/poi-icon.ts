import * as L from 'leaflet';
import { Category } from '../models/content';

/**
 * Crteži za novčiće, po polju `icon` iz `categories.json`.
 * Crtani su linijom u polju 24 × 24, kao skica olovkom, i utiskuju se u novčić.
 */
export const DRAWINGS: Record<string, string> = {
  // Istorija: niz lukova, kao ruševine rimske građevine
  columns:
    'M3 19.5h18 M4.5 19.5v-6.5a2.25 2.25 0 0 1 4.5 0v6.5 M9.75 19.5v-7.5a2.25 2.25 0 0 1 4.5 0v7.5 M15 19.5v-6.5a2.25 2.25 0 0 1 4.5 0v6.5 M3.5 8.5h11l1.5-1.5 1.5 1 3-.5',
  // Kultura: pročelje sa zabatom i stubovima, kao muzej
  museum:
    'M3 9.5 12 4.5l9 5Z M5.5 11v6.5 M9.8 11v6.5 M14.2 11v6.5 M18.5 11v6.5 M3.5 17.5h17 M2.5 19.5h19',
  // Priroda: trska uz vodu
  tree: 'M7 20V9 M7 9c0-2 1-4 2-5 M12 20V6 M12 6c0-1.5.5-2.5 1.5-3.5 M17 20v-9 M17 11c0-2-1-3.5-2-4.5 M3 20.5c2-1 4-1 6 0s4 1 6 0 4-1 6 0',
  // Hrana i piće: amfora
  utensils:
    'M10 3.5h4 M10.5 3.5v2.5c-3 1.5-4.5 4-4.5 7 0 3.5 2.5 6 6 7.5 3.5-1.5 6-4 6-7.5 0-3-1.5-5.5-4.5-7V3.5 M9 7.5c-1.5 0-2.5 1-2.5 2.5 M15 7.5c1.5 0 2.5 1 2.5 2.5',
  // Smeštaj: vrata pod lukom
  bed: 'M5 20.5V10a7 7 0 0 1 14 0v10.5 M9 20.5v-7a3 3 0 0 1 6 0v7 M3.5 20.5h17',
  // Korisno: slovo „i”
  info: 'M12 7.5v.5 M12 11v7 M10 18h4',
};

/** Boja i crtež za mesto čija kategorija ne postoji u `categories.json`. */
export const FALLBACK_COLOR = '#6f675b';
const FALLBACK_DRAWING = 'info';

/** Prečnik novčića u pikselima. */
const SIZE = 40;

/** Dodatni podaci za marker. */
export interface PoiIconOptions {
  /** Naziv mesta, prikazuje se kao natpis pored novčića. */
  label: string;
  /** Redni broj markera; određuje kada se novčić pojavi pri učitavanju i čini id prelaza jedinstvenim. */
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

/** Posvetli (`amount` > 0) ili potamni (`amount` < 0) boju zapisanu kao `#rrggbb`. */
export function shade(hex: string, amount: number): string {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mixed = channels.map((c) =>
    Math.round(amount > 0 ? c + (255 - c) * amount : c * (1 + amount)),
  );
  return '#' + mixed.map((c) => c.toString(16).padStart(2, '0')).join('');
}

/** Tačkice po obodu, kao na rimskom novcu. */
function beads(radius: number, count: number): string {
  let dots = '';
  for (let i = 0; i < count; i++) {
    const a = (2 * Math.PI * i) / count;
    const x = (20 + radius * Math.cos(a)).toFixed(2);
    const y = (20 + radius * Math.sin(a)).toFixed(2);
    dots += `<circle cx="${x}" cy="${y}" r="0.95"/>`;
  }
  return dots;
}

/**
 * Pravi marker mesta (FZ-02): novčić u boji kategorije, sa reljefom, tačkicama po obodu
 * i utisnutim crtežom kategorije, uz natpis sa nazivom mesta.
 * Ako kategorija nije pronađena ili nema poznat crtež, koristi boju kamena i slovo „i”.
 */
export function createPoiIcon(category: Category | undefined, options: PoiIconOptions): L.DivIcon {
  const color = /^#[0-9a-f]{6}$/i.test(category?.color ?? '') ? category!.color : FALLBACK_COLOR;
  const drawing = DRAWINGS[category?.icon ?? FALLBACK_DRAWING] ?? DRAWINGS[FALLBACK_DRAWING];
  const gradientId = `coin-${options.index}`;
  // Crtež 24 × 24 smešten u središte novčića
  const art = `transform="translate(8.6 8.2) scale(0.95)"`;
  const line = `fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"`;

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 40 40" aria-hidden="true">` +
    `<defs><radialGradient id="${gradientId}" cx="35%" cy="30%" r="75%">` +
    `<stop offset="0" stop-color="${shade(color, 0.35)}"/>` +
    `<stop offset="0.55" stop-color="${color}"/>` +
    `<stop offset="1" stop-color="${shade(color, -0.35)}"/>` +
    `</radialGradient></defs>` +
    `<circle cx="20" cy="20" r="18.5" fill="url(#${gradientId})" stroke="${shade(color, -0.55)}" stroke-width="1.2"/>` +
    `<circle cx="20" cy="20" r="17" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="0.8"/>` +
    `<g fill="#fbf5e8">${beads(15.2, 26)}</g>` +
    // Utisnut crtež: tamna linija malo pomerena, svetla preko nje
    `<g transform="translate(0.7 0.8)"><path d="${drawing}" ${art} ${line} stroke="${shade(color, -0.6)}"/></g>` +
    `<path d="${drawing}" ${art} ${line} stroke="#fbf5e8"/>` +
    `</svg>`;

  const html =
    `<span class="coin" style="--i: ${options.index}">${svg}</span>` +
    `<span class="poi-label">${escapeHtml(options.label)}</span>`;

  return L.divIcon({
    html,
    className: 'poi-marker',
    iconSize: [SIZE, SIZE],
    // Središte novčića je tačka na mapi
    iconAnchor: [SIZE / 2, SIZE / 2],
  });
}
