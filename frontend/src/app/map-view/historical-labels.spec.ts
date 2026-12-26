import * as L from 'leaflet';
import { HISTORICAL_LABELS, createHistoricalLabel } from './historical-labels';

describe('createHistoricalLabel', () => {
  it('ispisuje antički naziv sa nagibom', () => {
    const marker = createHistoricalLabel(HISTORICAL_LABELS[0]);
    const html = (marker.options.icon as L.DivIcon).options.html as string;
    expect(html).toContain('SAVVS');
    expect(html).toContain('--angle: 28deg');
  });

  it('natpis ne prima klikove i ne dobija fokus', () => {
    const marker = createHistoricalLabel(HISTORICAL_LABELS[2]);
    expect(marker.options.interactive).toBe(false);
    expect(marker.options.keyboard).toBe(false);
  });
});

describe('HISTORICAL_LABELS', () => {
  it('svi natpisi su u okolini Sremske Mitrovice', () => {
    for (const label of HISTORICAL_LABELS) {
      expect(label.lat).toBeGreaterThan(44.9);
      expect(label.lat).toBeLessThan(45.05);
      expect(label.lng).toBeGreaterThan(19.45);
      expect(label.lng).toBeLessThan(19.75);
    }
  });
});
