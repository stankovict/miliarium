/** Jedan list lovora: sredina i nagib u stepenima. */
export interface LaurelLeaf {
  x: number;
  y: number;
  angle: number;
}

/** Tačka na krugu; ugao je u stepenima, 90° je dole (y osa ide nadole, kao u SVG-u). */
function onCircle(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

/**
 * Lovorov venac (FZ-14): dve grane koje se od dna penju levo i desno, kao venac na rimskom novcu.
 * Vraća listove obe grane; `perBranch` je broj listova na svakoj grani.
 */
export function laurelLeaves(cx: number, cy: number, r: number, perBranch: number): LaurelLeaf[] {
  const leaves: LaurelLeaf[] = [];
  for (let i = 0; i < perBranch; i++) {
    const t = i / (perBranch - 1);
    // Leva grana ide od dna (100°) nagore ulevo (215°), desna u ogledalu (80° do -35°)
    for (const [start, end, side] of [
      [100, 215, 1],
      [80, -35, -1],
    ] as const) {
      const deg = start + (end - start) * t;
      const [x, y] = onCircle(cx, cy, r, deg);
      // List leži uz granu, naizmenično malo ka spolja i ka unutra
      const tilt = i % 2 === 0 ? 28 : -28;
      leaves.push({ x, y, angle: deg + 90 * side + tilt * side });
    }
  }
  return leaves;
}

/** Putanja dve grane venca (lukovi po krugu), za SVG `d`. */
export function laurelStems(cx: number, cy: number, r: number): string {
  const [lx0, ly0] = onCircle(cx, cy, r, 96);
  const [lx1, ly1] = onCircle(cx, cy, r, 218);
  const [rx0, ry0] = onCircle(cx, cy, r, 84);
  const [rx1, ry1] = onCircle(cx, cy, r, -38);
  const f = (n: number) => n.toFixed(2);
  return (
    `M${f(lx0)} ${f(ly0)}A${r} ${r} 0 0 1 ${f(lx1)} ${f(ly1)}` +
    `M${f(rx0)} ${f(ry0)}A${r} ${r} 0 0 0 ${f(rx1)} ${f(ry1)}`
  );
}

/**
 * Zlatni venac oko donje polovine novčića na mapi, kao gotov SVG (Leaflet ne koristi Angular šablone).
 * Uzak je i nizak (grane samo do visine sredine novčića), da ne zauzima mesto kad je novčića mnogo.
 * Veličina je 48 × 48 px, a novčić od 40 px stoji u sredini.
 */
export function laurelBadgeSvg(): string {
  const c = 24;
  const r = 21.5;
  const leaves: LaurelLeaf[] = [];
  const perBranch = 5;
  for (let i = 0; i < perBranch; i++) {
    const t = i / (perBranch - 1);
    for (const [start, end, side] of [
      [104, 178, 1],
      [76, 2, -1],
    ] as const) {
      const deg = start + (end - start) * t;
      const [x, y] = onCircle(c, c, r, deg);
      const tilt = i % 2 === 0 ? 24 : -24;
      leaves.push({ x, y, angle: deg + 90 * side + tilt * side });
    }
  }
  const [lx0, ly0] = onCircle(c, c, r, 100);
  const [lx1, ly1] = onCircle(c, c, r, 182);
  const [rx0, ry0] = onCircle(c, c, r, 80);
  const [rx1, ry1] = onCircle(c, c, r, -2);
  const f = (n: number) => n.toFixed(2);
  const stems =
    `M${f(lx0)} ${f(ly0)}A${r} ${r} 0 0 1 ${f(lx1)} ${f(ly1)}` +
    `M${f(rx0)} ${f(ry0)}A${r} ${r} 0 0 0 ${f(rx1)} ${f(ry1)}`;
  const leafMarkup = leaves
    .map(
      (l) =>
        `<ellipse cx="${f(l.x)}" cy="${f(l.y)}" rx="3.2" ry="1.3" ` +
        `transform="rotate(${l.angle.toFixed(1)} ${f(l.x)} ${f(l.y)})"/>`,
    )
    .join('');
  return (
    '<svg class="laurel-badge" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">' +
    `<path class="laurel-badge__stem" d="${stems}"/>` +
    `<g class="laurel-badge__leaves">${leafMarkup}</g></svg>`
  );
}

/**
 * Listovi za malu ikonicu: na svakoj tački grane par listova (spolja i unutra),
 * ukoso ka vrhu grane, kao na crtežu lovorove grančice. Tako je venac prepoznatljiv i na 18 px.
 */
export function laurelIconLeaves(cx: number, cy: number, r: number, pairs: number): LaurelLeaf[] {
  const leaves: LaurelLeaf[] = [];
  for (let i = 0; i < pairs; i++) {
    const t = (i + 0.5) / pairs;
    for (const [start, end, side] of [
      [100, 225, 1],
      [80, -45, -1],
    ] as const) {
      const deg = start + (end - start) * t;
      const [x, y] = onCircle(cx, cy, r, deg);
      // Pravac grane (ka vrhu) i pravac ka spolja (od središta kruga)
      const along = deg + 90 * side;
      const rad = (deg * Math.PI) / 180;
      for (const way of [1, -1]) {
        const off = 1.7 * way;
        leaves.push({
          x: x + Math.cos(rad) * off,
          y: y + Math.sin(rad) * off,
          angle: along - 38 * way * side,
        });
      }
    }
  }
  return leaves;
}
