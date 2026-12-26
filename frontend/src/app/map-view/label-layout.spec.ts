import { Box, LabelItem, overlaps, pickVisibleLabels } from './label-layout';

/** Pravougaonik od tačke (x, y) zadate širine i visine. */
const box = (x: number, y: number, w: number, h: number): Box => ({
  left: x,
  top: y,
  right: x + w,
  bottom: y + h,
});

/** Mesto sa teserom 34 × 34 na (x, y) i natpisom desno od nje. */
const place = (x: number, y: number, labelWidth = 100): LabelItem => ({
  marker: box(x, y, 34, 34),
  label: box(x + 38, y + 8, labelWidth, 18),
});

describe('overlaps', () => {
  it('prepoznaje preklapanje', () => {
    expect(overlaps(box(0, 0, 10, 10), box(5, 5, 10, 10))).toBe(true);
  });

  it('pravougaonici daleko jedan od drugog se ne preklapaju', () => {
    expect(overlaps(box(0, 0, 10, 10), box(50, 50, 10, 10))).toBe(false);
  });

  it('računa i mali razmak', () => {
    expect(overlaps(box(0, 0, 10, 10), box(12, 0, 10, 10))).toBe(true);
    expect(overlaps(box(0, 0, 10, 10), box(12, 0, 10, 10), 0)).toBe(false);
  });
});

describe('pickVisibleLabels', () => {
  it('prikazuje sve natpise koji se ne preklapaju', () => {
    expect(pickVisibleLabels([place(0, 0), place(0, 100)])).toEqual([true, true]);
  });

  it('kod preklapanja prikazuje važniji (raniji) natpis', () => {
    // Drugo mesto je odmah ispod prvog, pa mu natpis seče natpis prvog
    expect(pickVisibleLabels([place(0, 0), place(0, 20)])).toEqual([true, false]);
  });

  it('krije natpis koji bi prekrio teseru drugog mesta', () => {
    // Drugo mesto stoji tačno na putu natpisa prvog
    expect(pickVisibleLabels([place(0, 0), place(80, 0, 10)])).toEqual([false, true]);
  });

  it('uvek prikazuje prvi natpis kada je keepFirst tačno', () => {
    expect(pickVisibleLabels([place(0, 0), place(80, 0, 10)], true)).toEqual([true, false]);
  });
});
