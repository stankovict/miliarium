import { Component, ElementRef, computed, input, output, viewChild } from '@angular/core';
import { Poi, Tour, TourMode } from '../models/content';
import { OUTLINES } from '../poi-detail/poi-detail';
import { formatDistance, formatDuration, stopsLabel, toRoman, tourMeta } from './tour-format';

/** Grupa u listi tura: naslov i ture tog načina obilaska. */
interface TourGroup {
  mode: TourMode;
  label: string;
  tours: Tour[];
}

/** Naslovi grupa, redom kojim se prikazuju. */
const GROUPS: { mode: TourMode; label: string }[] = [
  { mode: 'walk', label: 'Pešice' },
  { mode: 'drive', label: 'Vožnjom' },
];

/**
 * List sa turama (FZ-07), na istom mestu i u istom izgledu kao karton mesta.
 * Bez izabrane ture prikazuje listu podeljenu na pešačke i ture za vožnju;
 * sa izabranom turom prikazuje njen opis i stanice redom obilaska (FZ-08).
 * Dugme „Kreni” uključuje obilazak: jedna stanica u listu i prelazak na
 * sledeću ili prethodnu (FZ-09).
 */
@Component({
  selector: 'app-tour-panel',
  styleUrl: './tour-panel.scss',
  templateUrl: './tour-panel.html',
  host: {
    role: 'dialog',
    'aria-modal': 'false',
    '[attr.aria-labelledby]': '"tour-panel-title"',
    '(keydown.escape)': 'closed.emit()',
  },
})
export class TourPanel {
  /** Sve ture iz `tours.json`. */
  readonly tours = input.required<readonly Tour[]>();

  /** Sva mesta, da bi se stanice prikazale po nazivu. */
  readonly pois = input.required<readonly Poi[]>();

  /** Izabrana tura; `undefined` znači da se prikazuje lista. */
  readonly selected = input<Tour | undefined>();

  /** Redni broj (od 0) stanice u obilasku; `undefined` znači da obilazak nije počeo. */
  readonly stopIndex = input<number | undefined>();

  /** Javlja turu izabranu u listi. */
  readonly selectTour = output<Tour>();

  /** Javlja povratak na listu svih tura. */
  readonly back = output<void>();

  /** Javlja zatvaranje lista (dugme „zatvori" ili taster Esc). */
  readonly closed = output<void>();

  /**
   * Javlja prelazak na stanicu obilaska (redni broj od 0),
   * ili `undefined` za povratak na pregled ture.
   */
  readonly stepTo = output<number | undefined>();

  /** Javlja stanicu na koju je korisnik kliknuo, da se otvori njen karton. */
  readonly stopPicked = output<Poi>();

  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');

  protected readonly outlines = OUTLINES;
  protected readonly meta = tourMeta;
  protected readonly roman = toRoman;
  protected readonly duration = formatDuration;
  protected readonly distance = formatDistance;
  protected readonly stops = stopsLabel;

  /** Ture podeljene po načinu obilaska; prazne grupe se ne prikazuju. */
  protected readonly groups = computed<TourGroup[]>(() =>
    GROUPS.map((g) => ({ ...g, tours: this.tours().filter((t) => t.mode === g.mode) })).filter(
      (g) => g.tours.length > 0,
    ),
  );

  /** Stanice izabrane ture, redom; oznake koje ne postoje u `pois.json` se preskaču. */
  protected readonly stopList = computed(() => {
    const byId = new Map(this.pois().map((p) => [p.id, p]));
    return (this.selected()?.poiIds ?? [])
      .map((id) => byId.get(id))
      .filter((p): p is Poi => p !== undefined);
  });

  /** Trenutna stanica obilaska; `undefined` van obilaska ili ako broj nije ispravan. */
  protected readonly currentStop = computed(() => {
    const index = this.stopIndex();
    return index === undefined ? undefined : this.stopList()[index];
  });

  /** Da li je trenutna stanica poslednja u turi. */
  protected readonly isLastStop = computed(
    () => (this.stopIndex() ?? 0) >= this.stopList().length - 1,
  );

  /** Stavlja fokus na naslov lista, da čitač ekrana pročita gde je korisnik. */
  focusTitle(): void {
    this.title().nativeElement.focus();
  }
}
