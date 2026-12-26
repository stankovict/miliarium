import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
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
import { CoinMark } from '../coin-mark/coin-mark';
import { LaurelIcon } from '../favorites/laurel-icon';
import { SheetHandle } from '../sheet-handle/sheet-handle';
import { attachSheetDrag } from '../sheet-handle/sheet-swipe';
import { LanguageService } from '../i18n/language.service';
import { MessageKey } from '../i18n/messages';
import { Category, Poi } from '../models/content';
import { OUTLINES } from '../poi-detail/poi-detail';
import { LatLng, formatMeters, nearbyList } from './nearby';

/**
 * List „U blizini” (FZ-13, SK-03): sva mesta poređana od najbližeg korisniku.
 * Dok se lokacija traži, to piše; ako lokacija nije dostupna, prikazuje poruku
 * i mesta po nazivu. Klik na mesto otvara njegov karton.
 * Sačuvana mesta (FZ-14) su na vrhu, u posebnom delu.
 */
@Component({
  imports: [CoinMark, LaurelIcon, NgTemplateOutlet, SheetHandle],
  selector: 'app-nearby-panel',
  styleUrl: './nearby-panel.scss',
  templateUrl: './nearby-panel.html',
  host: {
    '[class.is-expanded]': 'expanded()',
    role: 'dialog',
    'aria-modal': 'false',
    '[attr.aria-labelledby]': '"nearby-panel-title"',
    '(keydown.escape)': 'closed.emit()',
  },
})
export class NearbyPanel {
  /** Jezik interfejsa (FZ-10). */
  protected readonly i18n = inject(LanguageService);

  /** Sva mesta. */
  readonly pois = input.required<readonly Poi[]>();

  /** Sve kategorije, za novčić i naziv kategorije uz mesto. */
  readonly categories = input.required<readonly Category[]>();

  /** Lokacija korisnika; `undefined` dok se traži ili ako nije dostupna. */
  readonly origin = input<LatLng | undefined>();

  /** Da li se lokacija još traži. */
  readonly locating = input(false);

  /** Razlog zašto lokacija nije dostupna (ključ teksta); `undefined` kada nema greške. */
  readonly error = input<MessageKey | undefined>();

  /** Oznake sačuvanih mesta (FZ-14). */
  readonly favoriteIds = input<ReadonlySet<string>>(new Set());

  /** Da li je list na telefonu otvoren do kraja (ručica). */
  protected readonly expanded = signal(false);

  /** Javlja mesto izabrano u listi. */
  readonly picked = output<Poi>();

  /** Javlja zatvaranje lista (dugme „zatvori” ili taster Esc). */
  readonly closed = output<void>();

  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');

  protected readonly outlines = OUTLINES;

  /** Element lista; na telefonu je to list koji se skroluje. */
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    // Na telefonu list prati prst: nizak se vuče sa bilo kog mesta, visok se spušta nadole
    afterNextRender(() => {
      const stop = attachSheetDrag(this.host.nativeElement, {
        canDrag: () => true,
        isExpanded: () => this.expanded(),
        setExpanded: (expanded) => this.expanded.set(expanded),
      });
      this.destroyRef.onDestroy(stop);
    });
    // Spušten list se ne skroluje, pa se vraća na vrh, da se vide ručica i naslov
    effect(() => {
      if (!this.expanded()) {
        untracked(() => {
          this.host.nativeElement.scrollTop = 0;
        });
      }
    });
  }

  /** Mesta sa udaljenošću, poređana za prikaz. */
  protected readonly items = computed(() =>
    nearbyList(this.pois(), this.origin(), this.i18n.lang()),
  );

  /** Sačuvana mesta, istim redosledom kao cela lista. */
  protected readonly savedItems = computed(() =>
    this.items().filter((item) => this.favoriteIds().has(item.poi.id)),
  );

  /** Mesta koja nisu sačuvana. */
  protected readonly otherItems = computed(() =>
    this.items().filter((item) => !this.favoriteIds().has(item.poi.id)),
  );

  /** Kategorije po oznaci, za brz pristup u šablonu. */
  protected readonly categoryById = computed(
    () => new Map(this.categories().map((c) => [c.id, c])),
  );

  /** Udaljenost za prikaz, na jeziku interfejsa. */
  protected distance(meters: number): string {
    return formatMeters(meters, this.i18n.lang());
  }

  /**
   * Stavlja fokus na naslov lista, da čitač ekrana pročita gde je korisnik.
   * List se pri tome ne pomera, da na telefonu ručica i naslov ne odu van ekrana.
   */
  focusTitle(): void {
    this.title().nativeElement.focus({ preventScroll: true });
  }
}
