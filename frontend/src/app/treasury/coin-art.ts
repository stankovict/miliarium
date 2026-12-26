import { CoinMetal } from '../models/content';

/** Boje metala: prelaz od svetle do tamne strane i boja reljefa (slova, obod). */
const METALI: Record<CoinMetal, { stops: string[]; relief: string }> = {
  bronze: { stops: ['#e3a97c', '#b86a3c', '#7f4224', '#5a2d17'], relief: '#f3d3b2' },
  silver: { stops: ['#f6f3ec', '#d2ccc0', '#9e988c', '#6c675d'], relief: '#4f4a42' },
  gold: { stops: ['#fff1b8', '#e8b54a', '#b5831f', '#7a5410'], relief: '#6b4a0c' },
};

/** Brojač za jedinstvene oznake prelaza u SVG-u (iste oznake na dva novčića kvare boje). */
let nextId = 0;

/** Pretvara tekst u broj, da isti novčić uvek dobije isti nepravilan oblik. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

/** Jednostavan generator „slučajnih” brojeva koji za isto seme daje isti niz (mulberry32). */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Zaokružuje broj za SVG, da putanje budu kratke. */
const n = (value: number) => value.toFixed(2);

/**
 * Nepravilan krug, kao ručno iskovan novčić ili rukom povučena linija:
 * tačke na krugu sa malim odstupanjem poluprečnika, spojene mekim krivama.
 */
function wobblyCircle(
  cx: number,
  cy: number,
  r: number,
  wobble: number,
  rand: () => number,
): string {
  const count = 14;
  const points: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + rand() * 0.15;
    const radius = r * (1 + (rand() - 0.5) * 2 * wobble);
    points.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
  }
  const mid = (a: [number, number], b: [number, number]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(points[count - 1], points[0]);
  let d = `M${n(start[0])} ${n(start[1])}`;
  for (let i = 0; i < count; i++) {
    const p = points[i];
    const m = mid(p, points[(i + 1) % count]);
    d += `Q${n(p[0])} ${n(p[1])} ${n(m[0])} ${n(m[1])}`;
  }
  return d + 'Z';
}

/** Zamenjuje znakove koji bi pokvarili SVG (natpisi dolaze iz JSON-a). */
function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** Šta se crta na novčiću. */
export interface CoinArt {
  /** Veličina u pikselima. */
  size: number;
  metal: CoinMetal;
  /** Tekst u sredini: rimski broj stanice ili slovo cara. */
  center: string;
  /** Natpis po obodu; na malim novčićima (ispod 40 px) se ne crta, jer se ne bi pročitao. */
  legend?: string;
  /** Seme oblika: isti tekst daje isti nepravilan obod. */
  seed: string;
}

/**
 * Osvojen novčić (FZ-18): nepravilan, ručno iskovan obod od metala, tanak obod iznutra,
 * natpis po obodu kao na rimskom novcu i broj ili slovo u sredini.
 */
export function coinSvg(art: CoinArt): string {
  const rand = seeded(hash(art.seed));
  const id = `kov-${nextId++}`;
  const metal = METALI[art.metal];
  const showLegend = !!art.legend && art.size >= 40;
  const centerSize = art.center.length > 2 ? 26 : 32;
  const stops = metal.stops
    .map((color, i) => `<stop offset="${[0, 0.45, 0.8, 1][i]}" stop-color="${color}"/>`)
    .join('');
  const legend = showLegend
    ? `<path id="${id}-p" d="M50 50m-33 0a33 33 0 1 1 66 0a33 33 0 1 1-66 0" fill="none"/>` +
      `<text font-size="9" font-weight="700" letter-spacing="1.3" fill="${metal.relief}">` +
      `<textPath href="#${id}-p" startOffset="3%">${escapeXml(art.legend ?? '')} ·</textPath></text>`
    : '';
  return (
    `<svg class="roman-coin" viewBox="0 0 100 100" width="${art.size}" height="${art.size}" aria-hidden="true">` +
    `<defs><radialGradient id="${id}" cx="34%" cy="28%" r="80%">${stops}</radialGradient></defs>` +
    `<path d="${wobblyCircle(50, 50, 46, 0.035, rand)}" fill="url(#${id})" stroke="#3a1a0b" stroke-width="1.8"/>` +
    `<path d="${wobblyCircle(50, 50, 40, 0.025, rand)}" fill="none" stroke="${metal.relief}" stroke-opacity=".55" stroke-width="1.1"/>` +
    legend +
    `<text x="50" y="${50 + centerSize * 0.36}" text-anchor="middle" font-size="${centerSize}" ` +
    `font-weight="800" fill="${metal.relief}">${escapeXml(art.center)}</text></svg>`
  );
}

/**
 * Prazan otisak novčića koji još nije osvojen: nepravilna udubina u papiru,
 * blaga senka sa gornje strane i broj stanice, kao utisnut u list.
 */
export function imprintSvg(size: number, label: string, seed: string): string {
  const rand = seeded(hash(seed));
  const id = `otisak-${nextId++}`;
  return (
    `<svg class="roman-coin roman-coin--empty" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">` +
    `<defs><radialGradient id="${id}" cx="50%" cy="58%" r="62%">` +
    `<stop offset="0" stop-color="#efe5d0"/><stop offset="1" stop-color="#d9caa9"/></radialGradient></defs>` +
    `<path d="${wobblyCircle(50, 50, 45, 0.04, rand)}" fill="url(#${id})" stroke="#a89474" stroke-width="2"/>` +
    `<path d="${wobblyCircle(50, 47, 42, 0.04, rand)}" fill="none" stroke="rgb(70 45 20 / 22%)" stroke-width="4"/>` +
    `<path d="${wobblyCircle(50, 50, 35, 0.04, rand)}" fill="none" stroke="#b9a684" stroke-width="1.3"/>` +
    `<text x="50" y="${50 + 30 * 0.36}" text-anchor="middle" font-size="30" font-weight="700" ` +
    `fill="#ad9876">${escapeXml(label)}</text></svg>`
  );
}
