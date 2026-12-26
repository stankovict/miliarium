import { Poi } from '../models/content';
import { distanceMeters, formatMeters, nearbyList } from './nearby';

describe('nearby', () => {
  const poi = (id: string, sr: string, lat: number, lng: number) =>
    ({ id, name: { sr, en: `${sr} EN` }, lat, lng }) as Poi;

  const center = { lat: 44.9764, lng: 19.6123 };
  const daleko = poi('daleko', 'Zasavica', 44.9558, 19.5061);
  const blizu = poi('blizu', 'Muzej', 44.9705, 19.6128);

  it('računa udaljenost u metrima', () => {
    // Centar grada do Muzeja Srema: oko 650 m
    const d = distanceMeters(center, blizu);
    expect(d).toBeGreaterThan(600);
    expect(d).toBeLessThan(700);
    expect(distanceMeters(center, center)).toBe(0);
  });

  it('sa lokacijom ređa od najbližeg mesta', () => {
    const list = nearbyList([daleko, blizu], center, 'sr');
    expect(list.map((i) => i.poi.id)).toEqual(['blizu', 'daleko']);
    expect(list[0].meters).toBeGreaterThan(0);
  });

  it('bez lokacije ređa po nazivu i ne prikazuje udaljenost', () => {
    const list = nearbyList([blizu, daleko], undefined, 'sr');
    expect(list.map((i) => i.poi.id)).toEqual(['blizu', 'daleko']);
    expect(list[0].meters).toBeUndefined();
  });

  it('piše metre do kilometra, a posle toga kilometre', () => {
    expect(formatMeters(347, 'sr')).toBe('350 m');
    expect(formatMeters(3, 'sr')).toBe('10 m');
    expect(formatMeters(1234, 'sr')).toBe('1,2 km');
    expect(formatMeters(1234, 'en')).toBe('1.2 km');
    expect(formatMeters(8650, 'sr')).toBe('8,7 km');
  });
});
