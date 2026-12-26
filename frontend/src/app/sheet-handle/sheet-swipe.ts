/** Koliko piksela prst mora da pređe nagore da bi se prevlačenje po listu računalo kao otvaranje. */
export const PRAG_PREVLACENJA_NAGORE = 24;

/**
 * Da li je pokret prsta od (`x0`, `y0`) do (`x1`, `y1`) prevlačenje nagore:
 * dovoljno dug i više uspravan nego vodoravan, da se ne pomeša sa dodirom ili pomeranjem u stranu.
 */
export function isSwipeUp(x0: number, y0: number, x1: number, y1: number): boolean {
  const up = y0 - y1;
  return up >= PRAG_PREVLACENJA_NAGORE && up > Math.abs(x1 - x0);
}

/**
 * Na telefonu nizak list (karton, ture, „U blizini”) ne može da se skroluje, pa prevlačenje
 * nagore bilo gde po njemu otvara ceo list, a ne samo prevlačenje ručice.
 * Sluša dodire prstom; `isLow` kaže da li je list trenutno nizak.
 * Vraća funkciju koja uklanja slušače.
 */
export function listenSwipeUp(
  element: HTMLElement,
  isLow: () => boolean,
  onSwipeUp: () => void,
): () => void {
  let start: { x: number; y: number } | undefined;
  const onStart = (event: TouchEvent) => {
    const touch = event.touches[0];
    start =
      event.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY } : undefined;
  };
  const onEnd = (event: TouchEvent) => {
    const touch = event.changedTouches[0];
    if (start && touch && isLow() && isSwipeUp(start.x, start.y, touch.clientX, touch.clientY)) {
      onSwipeUp();
    }
    start = undefined;
  };
  element.addEventListener('touchstart', onStart, { passive: true });
  element.addEventListener('touchend', onEnd, { passive: true });
  return () => {
    element.removeEventListener('touchstart', onStart);
    element.removeEventListener('touchend', onEnd);
  };
}
