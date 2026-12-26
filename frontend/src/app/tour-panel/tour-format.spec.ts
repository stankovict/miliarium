import { Tour } from '../models/content';
import { formatDistance, formatDuration, stopsLabel, toRoman, tourMeta } from './tour-format';

describe('tour-format', () => {
  it('piše „stanica" u pravom obliku', () => {
    expect(stopsLabel(1)).toBe('1 stanica');
    expect(stopsLabel(2)).toBe('2 stanice');
    expect(stopsLabel(4)).toBe('4 stanice');
    expect(stopsLabel(5)).toBe('5 stanica');
    expect(stopsLabel(12)).toBe('12 stanica');
    expect(stopsLabel(21)).toBe('21 stanica');
    expect(stopsLabel(23)).toBe('23 stanice');
  });

  it('piše trajanje u minutima i satima', () => {
    expect(formatDuration(25)).toBe('25 min');
    expect(formatDuration(60)).toBe('1 h');
    expect(formatDuration(95)).toBe('1 h 35 min');
  });

  it('piše dužinu sa decimalnim zarezom', () => {
    expect(formatDistance(0.4)).toBe('0,4 km');
    expect(formatDistance(12)).toBe('12 km');
  });

  it('spaja trajanje, dužinu i broj stanica', () => {
    const tour = { durationMin: 25, distanceKm: 0.4, poiIds: ['a', 'b'] } as Tour;
    expect(tourMeta(tour)).toBe('25 min · 0,4 km · 2 stanice');
  });

  it('pretvara broj u rimski', () => {
    expect(toRoman(2)).toBe('II');
    expect(toRoman(4)).toBe('IV');
    expect(toRoman(9)).toBe('IX');
    expect(toRoman(14)).toBe('XIV');
  });

  it('na engleskom piše stops i decimalnu tačku', () => {
    expect(stopsLabel(1, 'en')).toBe('1 stop');
    expect(stopsLabel(3, 'en')).toBe('3 stops');
    expect(formatDistance(0.4, 'en')).toBe('0.4 km');
  });
});
