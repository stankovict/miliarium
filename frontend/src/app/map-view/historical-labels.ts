import * as L from 'leaflet';
import { escapeHtml } from './poi-icon';

/** Antički naziv ispisan na mapi, preko savremenog grada. */
export interface HistoricalLabel {
  /** Tekst natpisa, rimskim slovima (V umesto U). */
  text: string;
  /** Savremeni naziv, za čitače ekrana. */
  modern: string;
  /** Tačka na kojoj stoji središte natpisa (WGS84). */
  lat: number;
  lng: number;
  /** Nagib natpisa u stepenima, da prati reku ili grad. */
  angle: number;
  /** Veći natpis (za grad) ili manji (za reku). */
  size: 'large' | 'small';
}

/**
 * Antički nazivi: Savus je latinski naziv Save, Sirmium naziv grada.
 * Nazivi su istorijski tačni; položaj i nagib su izabrani da natpis prati reku
 * i središte grada, nisu oznaka tačnog arheološkog položaja.
 */
export const HISTORICAL_LABELS: readonly HistoricalLabel[] = [
  { text: 'SAVVS', modern: 'Sava', lat: 44.9746, lng: 19.5518, angle: 28, size: 'small' },
  { text: 'SAVVS', modern: 'Sava', lat: 44.9576, lng: 19.6496, angle: 9, size: 'small' },
  { text: 'SIRMIVM', modern: 'Sirmijum', lat: 44.9627, lng: 19.622, angle: 0, size: 'large' },
];

/** Pravi Leaflet oznaku za antički natpis; natpis ne prima klikove. */
export function createHistoricalLabel(label: HistoricalLabel): L.Marker {
  const html =
    `<span class="historical-label historical-label--${label.size}" ` +
    `style="--angle: ${label.angle}deg" title="${escapeHtml(label.modern)}">` +
    `${escapeHtml(label.text)}</span>`;

  return L.marker([label.lat, label.lng], {
    icon: L.divIcon({ html, className: 'historical-marker', iconSize: [0, 0] }),
    interactive: false,
    keyboard: false,
    pane: 'historical',
  });
}
