import { isSwipeUp, PRAG_PREVLACENJA_NAGORE } from './sheet-swipe';

describe('isSwipeUp', () => {
  it('prepoznaje dovoljno dugo prevlačenje nagore', () => {
    expect(isSwipeUp(100, 400, 104, 400 - PRAG_PREVLACENJA_NAGORE)).toBe(true);
  });

  it('ne računa kratak pokret, kao kod običnog dodira', () => {
    expect(isSwipeUp(100, 400, 100, 400 - PRAG_PREVLACENJA_NAGORE + 1)).toBe(false);
  });

  it('ne računa prevlačenje nadole', () => {
    expect(isSwipeUp(100, 300, 100, 400)).toBe(false);
  });

  it('ne računa pokret koji je više u stranu nego nagore', () => {
    expect(isSwipeUp(100, 400, 160, 360)).toBe(false);
  });
});
