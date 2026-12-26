import * as L from 'leaflet';
import { Poi, Tour } from '../models/content';

/** Boja linije ture: tamna terakota, kao tamna strana novčića. */
const BOJA_RUTE = '#8a3a22';

/**
 * Tačke linije ture: iz polja `route` (GeoJSON ima redosled dužina, širina, pa se okreće),
 * a ako ga nema, stanice redom, pa se crtaju prave linije između njih (6.4).
 */
export function routePoints(tour: Tour, pois: readonly Poi[]): L.LatLngTuple[] {
  if (tour.route && tour.route.coordinates.length >= 2) {
    return tour.route.coordinates.map(([lng, lat]) => [lat, lng] as L.LatLngTuple);
  }
  const byId = new Map(pois.map((p) => [p.id, p]));
  return tour.poiIds
    .map((id) => byId.get(id))
    .filter((p): p is Poi => p !== undefined)
    .map((p) => [p.lat, p.lng] as L.LatLngTuple);
}

/**
 * Crta liniju ture: puna tamnocrvena linija sa svetlim obodom, da se vidi na svakoj podlozi.
 * Linija ide ispod novčića i ne prima klikove.
 */
export function createRouteLayer(points: L.LatLngTuple[]): L.LayerGroup {
  const common: L.PolylineOptions = {
    interactive: false,
    lineCap: 'round',
    lineJoin: 'round',
  };
  return L.layerGroup([
    L.polyline(points, { ...common, color: '#fffaf0', weight: 9, opacity: 0.85 }),
    L.polyline(points, { ...common, color: BOJA_RUTE, weight: 4, opacity: 1 }),
  ]);
}

/**
 * Dodaje novčiću stanice zlatnu značku sa rednim brojem (1, 2, 3…),
 * ili je sklanja kada je `order` `undefined`.
 * Ako je data `coinMarkup` (SVG novčića ili otiska iz zbirke, FZ-18), značka je taj novčić.
 */
export function setStopBadge(
  markerElement: HTMLElement | undefined,
  order: number | undefined,
  coinMarkup?: string,
): void {
  if (!markerElement) {
    return;
  }
  markerElement.querySelector('.stop-badge')?.remove();
  markerElement.classList.toggle('in-tour', order !== undefined);
  if (order === undefined) {
    return;
  }
  const badge = document.createElement('span');
  badge.className = 'stop-badge';
  badge.setAttribute('aria-hidden', 'true');
  if (coinMarkup) {
    badge.classList.add('stop-badge--coin');
    badge.innerHTML = coinMarkup;
  } else {
    badge.textContent = String(order);
  }
  markerElement.querySelector('.coin')?.appendChild(badge);
}
