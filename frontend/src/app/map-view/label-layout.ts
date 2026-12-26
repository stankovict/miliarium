/** Pravougaonik na ekranu, u pikselima (kao `DOMRect`). */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Natpis jednog mesta i tesera kojoj pripada. */
export interface LabelItem {
  label: Box;
  marker: Box;
}

/** Najmanji razmak (px) između natpisa i drugih elemenata, da se ne dodiruju. */
const RAZMAK = 3;

/** Da li se dva pravougaonika preklapaju (uz mali razmak). */
export function overlaps(a: Box, b: Box, gap = RAZMAK): boolean {
  return (
    a.left < b.right + gap &&
    b.left < a.right + gap &&
    a.top < b.bottom + gap &&
    b.top < a.bottom + gap
  );
}

/**
 * Bira koji natpisi mogu da se prikažu, a da se ne preklapaju.
 * Prolazi redom (prvi je najvažniji): natpis se prikazuje ako ne seče već prikazan natpis
 * ni teseru nekog drugog mesta. Ako je `keepFirst` tačno, prvi natpis se prikazuje uvek
 * (izabrano mesto).
 * Vraća niz istog redosleda: `true` = prikaži, `false` = sakrij.
 */
export function pickVisibleLabels(items: LabelItem[], keepFirst = false): boolean[] {
  const shown: Box[] = [];

  return items.map((item, index) => {
    const forced = keepFirst && index === 0;
    const hitsLabel = shown.some((box) => overlaps(item.label, box));
    const hitsMarker = items.some(
      (other, otherIndex) => otherIndex !== index && overlaps(item.label, other.marker),
    );

    if (forced || (!hitsLabel && !hitsMarker)) {
      shown.push(item.label);
      return true;
    }
    return false;
  });
}
