import * as L from 'leaflet';
import { MessageKey } from '../i18n/messages';

/** Koliko dugo (ms) se čeka na lokaciju pre nego što se prijavi greška. */
export const ROK_ZA_LOKACIJU = 15000;

/** Šifre grešaka iz Geolocation API-ja (iste kao `GeolocationPositionError`). */
const ODBIJENO = 1;
const NEDOSTUPNO = 2;
const ISTEKLO_VREME = 3;

/**
 * Poruka za korisnika kada lokacija nije dostupna (NFZ-06), kao ključ teksta u `messages.ts`.
 * `code` je šifra iz `GeolocationPositionError`; `undefined` znači da pregledač
 * uopšte ne podržava lokaciju.
 */
export function locationErrorMessage(code: number | undefined): MessageKey {
  switch (code) {
    case ODBIJENO:
      return 'locDenied';
    case NEDOSTUPNO:
      return 'locUnavailable';
    case ISTEKLO_VREME:
      return 'locTimeout';
    default:
      return 'locUnsupported';
  }
}

/**
 * Pravi tačku „ovde si": plavi krug sa svetlim obodom i blagim talasom oko njega.
 * Ne prima klikove, da ne smeta markerima mesta.
 */
export function createUserMarker(latlng: L.LatLngExpression): L.Marker {
  return L.marker(latlng, {
    icon: L.divIcon({
      className: 'user-location',
      html: '<span class="user-location__pulse"></span><span class="user-location__dot"></span>',
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    }),
    interactive: false,
    keyboard: false,
    // Iznad novčića, da se uvek vidi gde je korisnik
    zIndexOffset: 1000,
  });
}

/** Pravi providan krug koji pokazuje koliko je lokacija precizna (poluprečnik u metrima). */
export function createAccuracyCircle(latlng: L.LatLngExpression, radius: number): L.Circle {
  return L.circle(latlng, {
    radius,
    color: '#2f5d8a',
    weight: 1,
    opacity: 0.5,
    fillColor: '#2f5d8a',
    fillOpacity: 0.08,
    interactive: false,
  });
}

/** Ikonica dugmeta: krug sa tačkom i četiri crtice, kao nišan na kompasu. */
const IKONICA =
  '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" ' +
  'stroke="currentColor" stroke-width="1.6" stroke-linecap="round">' +
  '<circle cx="12" cy="12" r="6.5"/><circle class="locate__dot" cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/>' +
  '<path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/></svg>';

/**
 * Leaflet kontrola sa dugmetom „Moja lokacija", ispod dugmadi za zum.
 * Pošto je prava Leaflet kontrola, pomera se zajedno sa zumom kada se otvori karton.
 * `onToggle` se poziva na svaki klik.
 */
export function createLocateControl(
  onToggle: () => void,
): L.Control & { button?: HTMLAnchorElement } {
  const control = new L.Control({ position: 'topright' }) as L.Control & {
    button?: HTMLAnchorElement;
  };
  control.onAdd = () => {
    const bar = L.DomUtil.create('div', 'leaflet-bar locate');
    const button = L.DomUtil.create('a', 'locate__button', bar);
    button.href = '#';
    button.setAttribute('role', 'button');
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = IKONICA;
    // Klik na dugme ne sme da stigne do mape (inače bi zatvorio karton)
    L.DomEvent.disableClickPropagation(bar);
    L.DomEvent.on(button, 'click', (event) => {
      L.DomEvent.preventDefault(event);
      onToggle();
    });
    control.button = button;
    return bar;
  };
  return control;
}

/** Označava dugme kao uključeno ili isključeno (izgled i čitač ekrana). */
export function setLocateActive(button: HTMLElement | undefined, active: boolean): void {
  button?.classList.toggle('is-active', active);
  button?.setAttribute('aria-pressed', String(active));
}

/** Upisuje natpise dugmeta „Moja lokacija” na jeziku interfejsa (FZ-10). */
export function setLocateLabels(
  button: HTMLElement | undefined,
  title: string,
  label: string,
): void {
  if (button) {
    button.title = title;
    button.setAttribute('aria-label', label);
  }
}
