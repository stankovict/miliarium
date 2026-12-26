/**
 * Prevlačenje lista na telefonu (karton, ture, „U blizini”), kao u aplikacijama za mape:
 * list prati prst dok ga vučeš, a kad pustiš, sam se smesti nisko ili visoko,
 * zavisno od toga koliko je povučen i koliko brzo.
 * List se pomera samo preko `transform`, pa telefon ne mora ponovo da raspoređuje sadržaj.
 */

/** Koliko piksela prst mora da pređe pre nego što se pokret računa kao prevlačenje, a ne dodir. */
export const PRAG_POKRETA = 8;

/** Brzina prsta (px/ms) od koje se list smešta u smeru pokreta, bez obzira na položaj. */
export const PRAG_BRZINE = 0.3;

/** Najveći put (px) koji list mora da pređe da bi promenio stanje i kad je pokret spor. */
export const NAJVECI_PUT = 96;

/** Koliko poslednjih milisekundi pokreta se uzima za računanje brzine prsta. */
const PROZOR_BRZINE = 100;

/** Deo visine ekrana koji pokriva nizak list (isto kao 42dvh u styles.scss). */
export const VISINA_NISKOG_LISTA = 0.42;

/** Širina ekrana ispod koje se listovi prevlače (isto kao u styles.scss). */
const UZAN_EKRAN = '(max-width: 719px)';

/**
 * Pomeraj lista nadole (px) dok ga prst vuče van granica: iznad vrha ili ispod niskog položaja
 * list ide samo trećinu puta, kao da se rasteže, pa se vrati kad se pusti.
 */
export function rubberBand(offset: number, lowOffset: number): number {
  if (offset < 0) {
    return offset / 3;
  }
  if (offset > lowOffset) {
    return lowOffset + (offset - lowOffset) / 3;
  }
  return offset;
}

/**
 * Da li list posle puštanja treba da bude visok. Brz pokret odlučuje smer (nagore otvara,
 * nadole spušta). Spor pokret menja stanje ako je list prešao četvrtinu puta
 * (najviše `NAJVECI_PUT` piksela) od mesta gde je bio; inače se vraća.
 */
export function shouldExpand(
  offset: number,
  lowOffset: number,
  velocity: number,
  startedExpanded: boolean,
): boolean {
  if (velocity <= -PRAG_BRZINE) {
    return true;
  }
  if (velocity >= PRAG_BRZINE) {
    return false;
  }
  const threshold = Math.min(NAJVECI_PUT, lowOffset / 4);
  return startedExpanded ? offset < threshold : offset < lowOffset - threshold;
}

/**
 * Brzina prsta (px/ms, pozitivna nadole) iz poslednjih `PROZOR_BRZINE` milisekundi pokreta.
 * Uzorci su položaji prsta sa vremenom, redom kako su stizali.
 */
export function fingerVelocity(samples: readonly { y: number; t: number }[]): number {
  const last = samples[samples.length - 1];
  if (!last) {
    return 0;
  }
  const first = samples.find((s) => last.t - s.t <= PROZOR_BRZINE) ?? last;
  const dt = last.t - first.t;
  return dt > 0 ? (last.y - first.y) / dt : 0;
}

/** Šta list treba da zna o sebi da bi se prevlačio. */
export interface SheetDragOptions {
  /** Da li list sada može da se prevlači (npr. uska traka obilaska ne može). */
  canDrag: () => boolean;
  /** Da li je list visok. */
  isExpanded: () => boolean;
  /** Postavlja stanje lista posle puštanja. */
  setExpanded: (expanded: boolean) => void;
}

/**
 * Uključuje prevlačenje lista prstom. Nizak list se vuče sa bilo kog mesta; visok list se
 * spušta povlačenjem ručice ili povlačenjem nadole kad je sadržaj na vrhu, a inače se skroluje.
 * Vraća funkciju koja uklanja slušače.
 */
export function attachSheetDrag(element: HTMLElement, options: SheetDragOptions): () => void {
  let start: {
    x: number;
    y: number;
    expanded: boolean;
    lowOffset: number;
    fromTop: boolean;
  } | null = null;
  let mode: 'pending' | 'drag' | 'ignore' = 'ignore';
  let offset = 0;
  let samples: { y: number; t: number }[] = [];

  const narrow = () =>
    typeof window.matchMedia !== 'function' || window.matchMedia(UZAN_EKRAN).matches;

  const onStart = (event: TouchEvent) => {
    const touch = event.touches[0];
    if (event.touches.length !== 1 || !touch || !narrow() || !options.canDrag()) {
      start = null;
      mode = 'ignore';
      return;
    }
    const expanded = options.isExpanded();
    const height = element.getBoundingClientRect().height;
    const fromHandle = event.target instanceof Element && !!event.target.closest('.sheet-handle');
    start = {
      x: touch.clientX,
      y: touch.clientY,
      expanded,
      lowOffset: Math.max(0, height - window.innerHeight * VISINA_NISKOG_LISTA),
      fromTop: fromHandle || element.scrollTop <= 0,
    };
    mode = 'pending';
    samples = [{ y: touch.clientY, t: event.timeStamp }];
  };

  const onMove = (event: TouchEvent) => {
    const touch = event.touches[0];
    if (!start || !touch || mode === 'ignore') {
      return;
    }
    const dy = touch.clientY - start.y;
    const dx = touch.clientX - start.x;
    if (mode === 'pending') {
      if (Math.abs(dy) < PRAG_POKRETA && Math.abs(dx) < PRAG_POKRETA) {
        return;
      }
      const vertical = Math.abs(dy) > Math.abs(dx);
      // Visok list se vuče samo nadole i samo kad je sadržaj na vrhu; inače se skroluje
      const drag = vertical && (!start.expanded || (dy > 0 && start.fromTop));
      mode = drag ? 'drag' : 'ignore';
      if (!drag) {
        return;
      }
      element.classList.add('is-dragging');
    }
    event.preventDefault();
    offset = rubberBand((start.expanded ? 0 : start.lowOffset) + dy, start.lowOffset);
    element.style.transform = `translateY(${offset}px)`;
    samples.push({ y: touch.clientY, t: event.timeStamp });
    if (samples.length > 20) {
      samples.shift();
    }
  };

  const onEnd = () => {
    if (start && mode === 'drag') {
      const expanded = shouldExpand(
        offset,
        start.lowOffset,
        fingerVelocity(samples),
        start.expanded,
      );
      // Klasa odmah, da animacija krene ka pravom položaju već u sledećem kadru
      element.classList.toggle('is-expanded', expanded);
      element.classList.remove('is-dragging');
      element.style.transform = '';
      options.setExpanded(expanded);
    }
    start = null;
    mode = 'ignore';
  };

  element.addEventListener('touchstart', onStart, { passive: true });
  element.addEventListener('touchmove', onMove, { passive: false });
  element.addEventListener('touchend', onEnd);
  element.addEventListener('touchcancel', onEnd);
  return () => {
    element.removeEventListener('touchstart', onStart);
    element.removeEventListener('touchmove', onMove);
    element.removeEventListener('touchend', onEnd);
    element.removeEventListener('touchcancel', onEnd);
  };
}
