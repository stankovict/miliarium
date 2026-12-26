import { NAJVECI_PUT, PRAG_BRZINE, fingerVelocity, rubberBand, shouldExpand } from './sheet-swipe';

describe('rubberBand', () => {
  it('unutar granica list prati prst', () => {
    expect(rubberBand(120, 300)).toBe(120);
  });

  it('iznad vrha i ispod niskog položaja list ide samo trećinu puta', () => {
    expect(rubberBand(-30, 300)).toBe(-10);
    expect(rubberBand(330, 300)).toBe(310);
  });
});

describe('shouldExpand', () => {
  const low = 400;

  it('brz pokret nagore otvara list, gde god da je', () => {
    expect(shouldExpand(390, low, -PRAG_BRZINE, false)).toBe(true);
  });

  it('brz pokret nadole spušta list, gde god da je', () => {
    expect(shouldExpand(10, low, PRAG_BRZINE, true)).toBe(false);
  });

  it('spor pokret nagore otvara nizak list kad pređe prag puta', () => {
    expect(shouldExpand(low - NAJVECI_PUT - 1, low, 0, false)).toBe(true);
    expect(shouldExpand(low - NAJVECI_PUT + 20, low, 0, false)).toBe(false);
  });

  it('spor pokret nadole spušta visok list kad pređe prag puta', () => {
    expect(shouldExpand(NAJVECI_PUT + 1, low, 0, true)).toBe(false);
    expect(shouldExpand(NAJVECI_PUT - 20, low, 0, true)).toBe(true);
  });

  it('na kratkom listu prag je četvrtina puta', () => {
    expect(shouldExpand(200 - 51, 200, 0, false)).toBe(true);
    expect(shouldExpand(200 - 49, 200, 0, false)).toBe(false);
  });
});

describe('fingerVelocity', () => {
  it('računa brzinu iz poslednjih 100 ms pokreta', () => {
    const samples = [
      { y: 500, t: 0 },
      { y: 480, t: 200 },
      { y: 450, t: 250 },
      { y: 400, t: 300 },
    ];
    // Uzorak na tačno 100 ms ulazi u prozor: (400 − 480) / 100
    expect(fingerVelocity(samples)).toBeCloseTo(-0.8);
  });

  it('bez pokreta je brzina nula', () => {
    expect(fingerVelocity([])).toBe(0);
    expect(fingerVelocity([{ y: 10, t: 5 }])).toBe(0);
  });
});
