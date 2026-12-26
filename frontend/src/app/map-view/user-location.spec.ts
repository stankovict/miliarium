import * as L from 'leaflet';
import {
  createAccuracyCircle,
  createLocateControl,
  createUserMarker,
  locationErrorMessage,
  setLocateActive,
} from './user-location';

describe('locationErrorMessage', () => {
  it('objašnjava odbijenu dozvolu', () => {
    expect(locationErrorMessage(1)).toContain('odbijen');
  });

  it('objašnjava nedostupnu lokaciju', () => {
    expect(locationErrorMessage(2)).toContain('nije dostupna');
  });

  it('objašnjava isteklo vreme', () => {
    expect(locationErrorMessage(3)).toContain('na vreme');
  });

  it('javlja kada pregledač ne podržava lokaciju', () => {
    expect(locationErrorMessage(undefined)).toContain('ne podržava');
  });
});

describe('tačka lokacije', () => {
  it('ne prima klikove i stoji iznad markera mesta', () => {
    const marker = createUserMarker([44.97, 19.61]);
    expect(marker.options.interactive).toBe(false);
    expect(marker.options.zIndexOffset).toBeGreaterThan(0);
  });

  it('krug preciznosti ima poluprečnik u metrima', () => {
    expect(createAccuracyCircle([44.97, 19.61], 35).getRadius()).toBe(35);
  });
});

describe('dugme „Moja lokacija”', () => {
  let map: L.Map;
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    map = L.map(container).setView([44.97, 19.61], 14);
  });

  afterEach(() => {
    map.remove();
    container.remove();
  });

  it('na klik poziva prosleđenu funkciju', () => {
    const onToggle = vi.fn();
    const control = createLocateControl(onToggle).addTo(map);
    control.button?.click();
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('ima naziv za čitač ekrana i stanje uključeno/isključeno', () => {
    const control = createLocateControl(() => undefined).addTo(map);
    const button = control.button!;
    expect(button.getAttribute('aria-label')).toBe('Prikaži moju lokaciju');
    expect(button.getAttribute('aria-pressed')).toBe('false');

    setLocateActive(button, true);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.classList.contains('is-active')).toBe(true);
  });
});
