import { TestBed } from '@angular/core/testing';
import { Tour } from '../models/content';
import { coinSvg, imprintSvg } from './coin-art';
import { KLJUC_RIZNICE, TreasuryService } from './treasury.service';

describe('coin-art', () => {
  it('novčić ima natpis po obodu i broj u sredini', () => {
    const svg = coinSvg({
      size: 64,
      metal: 'bronze',
      center: 'II',
      legend: 'IMP PROBVS AVG',
      seed: 'a',
    });
    expect(svg).toContain('textPath');
    expect(svg).toContain('IMP PROBVS AVG');
    expect(svg).toContain('>II</text>');
  });

  it('na malom novčiću nema natpisa po obodu', () => {
    expect(
      coinSvg({ size: 24, metal: 'silver', center: '1', legend: 'X', seed: 'a' }),
    ).not.toContain('textPath');
  });

  it('isto seme daje isti oblik, a tekst iz podataka ne kvari SVG', () => {
    const a = coinSvg({ size: 48, metal: 'gold', center: '<P>', seed: 'isti' });
    const b = coinSvg({ size: 48, metal: 'gold', center: '<P>', seed: 'isti' });
    const path = (svg: string) => svg.match(/<path d="([^"]+)"/)?.[1];
    expect(path(a)).toBe(path(b));
    expect(a).not.toContain('<P>');
  });

  it('prazan otisak nosi broj stanice', () => {
    expect(imprintSvg(48, 'III', 'x')).toContain('>III</text>');
  });
});

describe('TreasuryService', () => {
  const tour = { id: 'tura', poiIds: ['a', 'b'] } as Tour;

  beforeEach(() => localStorage.removeItem(KLJUC_RIZNICE));
  afterEach(() => localStorage.removeItem(KLJUC_RIZNICE));

  it('osvaja novčić samo jednom', () => {
    const treasury = TestBed.inject(TreasuryService);
    expect(treasury.earn('tura', 'a')).toBe(true);
    expect(treasury.earn('tura', 'a')).toBe(false);
    expect(treasury.countFor(tour)).toBe(1);
    expect(treasury.isComplete(tour)).toBe(false);
  });

  it('kad su osvojene sve stanice, zbirka je kompletna', () => {
    const treasury = TestBed.inject(TreasuryService);
    treasury.earn('tura', 'a');
    treasury.earn('tura', 'b');
    expect(treasury.isComplete(tour)).toBe(true);
  });

  it('pamti osvojene novčiće na uređaju', () => {
    TestBed.inject(TreasuryService).earn('tura', 'b');
    TestBed.tick();
    expect(JSON.parse(localStorage.getItem(KLJUC_RIZNICE) ?? '[]')).toEqual(['tura:b']);
  });
});
