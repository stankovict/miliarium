import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { LanguageService } from '../i18n/language.service';
import { MessageKey } from '../i18n/messages';
import { Emperor, Poi, Tour, TourMode } from '../models/content';
import { SheetHandle } from '../sheet-handle/sheet-handle';
import { attachSheetDrag } from '../sheet-handle/sheet-swipe';
import { Treasury } from '../treasury/treasury';
import { TreasurySummary } from '../treasury/treasury-summary';
import { TreasuryService } from '../treasury/treasury.service';
import { OUTLINES } from '../poi-detail/poi-detail';
import { formatDistance, formatDuration, stopsLabel, toRoman, tourMeta } from './tour-format';

/** Grupa u listi tura: naslov i ture tog načina obilaska. */
interface TourGroup {
  mode: TourMode;
  label: MessageKey;
  tours: Tour[];
}

/** Naslovi grupa (ključevi tekstova), redom kojim se prikazuju. */
const GROUPS: { mode: TourMode; label: MessageKey }[] = [
  { mode: 'walk', label: 'walk' },
  { mode: 'drive', label: 'drive' },
];

/**
 * List sa turama (FZ-07), na istom mestu i u istom izgledu kao karton mesta.
 * Bez izabrane ture prikazuje listu podeljenu na pešačke i ture za vožnju;
 * sa izabranom turom prikazuje njen opis i stanice redom obilaska (FZ-08).
 * Dugme „Kreni” uključuje obilazak: jedna stanica u listu i prelazak na
 * sledeću ili prethodnu (FZ-09).
 */
@Component({
  imports: [SheetHandle, Treasury, TreasurySummary],
  selector: 'app-tour-panel',
  styleUrl: './tour-panel.scss',
  templateUrl: './tour-panel.html',
  host: {
    '[class.is-expanded]': 'expanded()',
    '[class.is-strip]': 'showStrip()',
    role: 'dialog',
    'aria-modal': 'false',
    '[attr.aria-labelledby]': '"tour-panel-title"',
    '(keydown.escape)': 'closed.emit()',
  },
})
export class TourPanel {
  /** Jezik interfejsa (FZ-10). */
  protected readonly i18n = inject(LanguageService);

  /** Sve ture iz `tours.json`. */
  readonly tours = input.required<readonly Tour[]>();

  /** Sva mesta, da bi se stanice prikazale po nazivu. */
  readonly pois = input.required<readonly Poi[]>();

  /** Izabrana tura; `undefined` znači da se prikazuje lista. */
  readonly selected = input<Tour | undefined>();

  /**
   * Da li je tura na telefonu smanjena na usku traku (posle „×” na kartonu).
   * U obilasku je traka uvek tu; ovo važi za pregled ture.
   */
  readonly minimized = input(false);

  /** Carevi čiji se novčići skupljaju na turama (FZ-18); bez njih nema riznice. */
  readonly emperors = input<readonly Emperor[]>([]);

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

  /** Javlja da traku treba ponovo raširiti u ceo list (pregled ture). */
  readonly restored = output<void>();

  /** Javlja stanicu na koju je korisnik kliknuo, da se otvori njen karton. */
  readonly stopPicked = output<Poi>();

  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');

  protected readonly outlines = OUTLINES;
  protected readonly roman = toRoman;
  protected readonly duration = formatDuration;

  private readonly treasury = inject(TreasuryService);
  private readonly injector = inject(Injector);

  /** Element lista; na telefonu je to list koji se skroluje. */
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    // Na telefonu list prati prst: nizak se vuče sa bilo kog mesta, visok se spušta nadole.
    // Uska traka obilaska se ne vuče.
    afterNextRender(() => {
      const stop = attachSheetDrag(this.host.nativeElement, {
        canDrag: () => !this.showStrip(),
        isExpanded: () => this.expanded(),
        setExpanded: (expanded) => this.expanded.set(expanded),
      });
      this.destroyRef.onDestroy(stop);
    });
    // Kad se uska traka ponovo raširi u list, list ponovo izlazi odozdo, kao pri otvaranju
    let wasStrip: boolean | undefined;
    effect(() => {
      const strip = this.showStrip();
      untracked(() => {
        if (wasStrip === true && !strip) {
          const host = this.host.nativeElement;
          host.classList.remove('is-rising');
          // Čitanje veličine primorava pregledač da primeni uklanjanje, pa animacija kreće ispočetka
          void host.offsetWidth;
          host.classList.add('is-rising');
        }
        wasStrip = strip;
      });
    });
    // Kad se promeni sadržaj (lista, tura, riznica), list se prikazuje od vrha
    effect(() => {
      this.selected();
      this.treasuryOpen();
      untracked(() => this.scrollToTop());
    });
    // Spušten list se ne skroluje, pa se vraća na vrh, da se vide ručica i naslov
    effect(() => {
      if (!this.expanded()) {
        untracked(() => this.scrollToTop());
      }
    });
  }

  /** Vraća sadržaj lista na vrh. */
  private scrollToTop(): void {
    this.host.nativeElement.scrollTop = 0;
  }

  /** Da li je list na telefonu otvoren do kraja (ručica). */
  protected readonly expanded = signal(false);

  /**
   * Da li se na telefonu prikazuje uska traka umesto lista: u obilasku ture
   * ili kad je tura smanjena. Na računaru traka je sakrivena stilom.
   */
  protected readonly showStrip = computed(
    () => this.selected() !== undefined && (this.stopIndex() !== undefined || this.minimized()),
  );

  /** Da li je otvoren album riznice (FZ-19). */
  protected readonly treasuryOpen = signal(false);

  /** Da li bar jedna tura ima cara, pa postoji šta da se skuplja. */
  protected readonly hasCollections = computed(() => {
    const ids = new Set(this.emperors().map((e) => e.id));
    return this.tours().some((t) => t.emperorId && ids.has(t.emperorId));
  });

  /**
   * Opis ture za listu, na jeziku interfejsa. Uz turu sa carem piše i koliko je novčića
   * osvojeno (npr. „· 1/2”), a kompletna zbirka dobija kvačicu.
   */
  protected meta(tour: Tour): string {
    const base = tourMeta(tour, this.i18n.lang());
    if (!tour.emperorId || !this.emperors().some((e) => e.id === tour.emperorId)) {
      return base;
    }
    this.treasury.earned();
    const done = this.treasury.isComplete(tour) ? ' ✓' : '';
    return `${base} · ${this.treasury.countFor(tour)}/${tour.poiIds.length}${done}`;
  }

  /** Otvara album riznice i stavlja fokus na njegov naslov. */
  protected openTreasury(): void {
    this.treasuryOpen.set(true);
    afterNextRender(() => this.focusTitle(), { injector: this.injector });
  }

  /** Vraća listu tura. */
  protected closeTreasury(): void {
    this.treasuryOpen.set(false);
    afterNextRender(() => this.focusTitle(), { injector: this.injector });
  }

  /** Dužina ture, na jeziku interfejsa. */
  protected distance(km: number): string {
    return formatDistance(km, this.i18n.lang());
  }

  /** Broj stanica, na jeziku interfejsa. */
  protected stops(count: number): string {
    return stopsLabel(count, this.i18n.lang());
  }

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

  /**
   * Stavlja fokus na naslov lista, da čitač ekrana pročita gde je korisnik.
   * List se pri tome ne pomera, da na telefonu ručica i naslov ne odu van ekrana.
   */
  focusTitle(): void {
    this.title().nativeElement.focus({ preventScroll: true });
  }
}
