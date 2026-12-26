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
import { ArchFigure } from '../arch-figure/arch-figure';
import { CoinMark } from '../coin-mark/coin-mark';
import { FavoritesService } from '../favorites/favorites.service';
import { LaurelIcon } from '../favorites/laurel-icon';
import { SheetHandle } from '../sheet-handle/sheet-handle';
import { attachSheetDrag } from '../sheet-handle/sheet-swipe';
import { LanguageService } from '../i18n/language.service';
import { MessageKey } from '../i18n/messages';
import { DRAWINGS } from '../map-view/poi-icon';
import { directionsUrl } from './directions';
import { placeUrl } from './share-link';
import { Category, ImageKind, Poi } from '../models/content';

/** Natpis na oznaci crteža, po vrsti slike (ključ teksta u `messages.ts`). */
const DRAWING_LABELS: Record<Exclude<ImageKind, 'fotografija'>, MessageKey> = {
  rekonstrukcija: 'reconstruction',
  ilustracija: 'illustration',
};

/**
 * Ručno ucrtani obrisi lista kartona i oker lista ispod (polje 400 × 600).
 * Razvlače se na veličinu kartona.
 */
export const OUTLINES = {
  sheet:
    'M19.6 4.7Q25.4 3.8 39.1 4.1Q52.9 4.4 66.2 4.4Q79.6 4.4 91.9 3.6Q104.3 2.9 119.2 3.2Q134.1 3.5 147.5 2.6Q160.9 1.8 173.7 2.0Q186.4 2.2 200.0 2.7Q213.6 3.2 226.2 2.7Q238.8 2.1 252.7 3.2Q266.6 4.3 280.8 3.1Q295.1 1.9 308.6 1.9Q322.1 1.8 335.3 1.8Q348.5 1.8 361.7 2.9Q375.0 4.0 380.7 4.6Q386.4 5.3 390.0 9.8Q393.6 14.3 394.8 20.4Q396.1 26.5 397.1 38.5Q398.2 50.5 398.3 64.0Q398.5 77.5 398.0 90.1Q397.6 102.6 398.0 116.5Q398.4 130.4 398.5 143.8Q398.5 157.2 397.4 169.5Q396.4 181.7 396.1 194.4Q395.9 207.2 395.8 220.5Q395.6 233.9 396.5 246.5Q397.3 259.1 397.4 272.8Q397.6 286.4 397.0 300.3Q396.4 314.1 396.7 326.4Q396.9 338.7 396.9 352.4Q396.9 366.1 396.3 379.7Q395.6 393.2 395.5 405.9Q395.5 418.7 396.8 430.6Q398.1 442.5 398.0 456.2Q397.9 469.8 397.6 482.3Q397.3 494.9 396.4 508.2Q395.5 521.6 397.0 534.7Q398.5 547.8 398.0 561.4Q397.5 575.0 396.1 580.7Q394.8 586.4 390.6 590.6Q386.4 594.8 380.5 595.7Q374.5 596.5 361.3 597.2Q348.2 597.9 334.0 597.8Q319.9 597.8 307.5 598.0Q295.2 598.2 280.5 598.3Q265.8 598.4 252.5 597.5Q239.1 596.5 226.4 597.4Q213.8 598.3 199.9 598.3Q186.0 598.4 172.9 597.4Q159.8 596.4 145.9 596.2Q132.1 596.0 118.3 595.9Q104.4 595.9 91.9 597.2Q79.5 598.6 65.1 597.1Q50.8 595.6 37.9 596.7Q25.0 597.9 19.5 596.0Q14.0 594.1 10.0 590.0Q6.1 585.9 4.1 580.6Q2.2 575.3 3.1 562.0Q4.0 548.7 3.4 534.9Q2.7 521.2 3.5 508.1Q4.3 494.9 3.7 483.1Q3.0 471.3 2.4 458.1Q1.8 444.8 3.1 431.5Q4.4 418.3 4.2 404.3Q3.9 390.4 3.4 377.4Q2.8 364.4 3.4 351.5Q4.1 338.6 3.5 326.7Q2.9 314.7 3.5 301.6Q4.1 288.4 3.5 274.6Q2.9 260.7 3.3 247.6Q3.7 234.5 3.0 221.2Q2.3 208.0 2.1 194.9Q1.9 181.7 3.2 169.6Q4.6 157.4 4.0 143.6Q3.4 129.8 2.9 116.0Q2.5 102.3 2.4 90.3Q2.3 78.3 3.2 64.5Q4.2 50.7 3.3 37.9Q2.5 25.0 4.0 19.4Q5.5 13.7 9.7 9.7Q13.8 5.6 19.6 4.7Z',
  rule: 'M22.3 11.4Q26.6 10.7 39.7 10.1Q52.7 9.5 65.6 9.9Q78.4 10.4 92.3 10.5Q106.2 10.6 119.5 10.6Q132.8 10.6 146.1 10.6Q159.3 10.7 173.2 10.2Q187.1 9.8 200.3 10.1Q213.5 10.4 226.5 10.3Q239.5 10.1 253.5 9.8Q267.6 9.5 281.0 9.9Q294.4 10.4 307.8 10.0Q321.2 9.6 333.8 10.1Q346.3 10.7 360.2 10.1Q374.0 9.6 378.0 10.9Q382.0 12.2 384.7 15.2Q387.4 18.3 388.4 22.3Q389.3 26.3 389.4 39.7Q389.5 53.1 389.9 65.3Q390.2 77.5 390.3 90.8Q390.3 104.0 390.6 117.6Q391.0 131.3 390.5 144.0Q390.0 156.8 390.2 170.0Q390.4 183.2 390.7 195.4Q391.0 207.6 390.4 221.3Q389.7 235.0 389.6 248.0Q389.6 261.1 389.3 274.4Q389.1 287.8 389.6 300.0Q390.1 312.2 390.2 325.5Q390.4 338.7 389.8 352.0Q389.3 365.2 389.3 377.9Q389.2 390.7 390.0 404.3Q390.8 417.9 389.9 431.0Q388.9 444.1 388.9 456.7Q388.9 469.3 389.9 482.6Q390.9 496.0 390.2 508.8Q389.6 521.5 389.7 534.3Q389.8 547.1 390.2 560.5Q390.7 574.0 389.0 577.9Q387.3 581.7 384.6 584.7Q381.9 587.8 378.2 588.8Q374.5 589.8 361.4 589.6Q348.3 589.4 334.9 590.2Q321.5 590.9 307.8 590.9Q294.1 590.9 280.4 590.8Q266.8 590.7 253.8 590.4Q240.8 590.0 227.1 590.2Q213.3 590.5 199.9 589.8Q186.4 589.1 173.4 589.3Q160.4 589.5 146.7 590.1Q133.0 590.6 119.3 589.8Q105.6 588.9 92.1 589.6Q78.7 590.2 65.6 589.8Q52.5 589.5 39.2 589.7Q26.0 589.9 21.9 589.1Q17.7 588.3 15.1 585.1Q12.4 581.8 11.1 578.3Q9.8 574.8 10.0 561.1Q10.2 547.4 10.1 534.6Q9.9 521.8 9.6 508.6Q9.2 495.4 9.4 482.9Q9.6 470.3 9.6 457.1Q9.6 443.9 10.3 431.1Q11.0 418.4 10.4 405.0Q9.7 391.6 9.7 378.3Q9.6 365.0 9.8 352.4Q10.0 339.8 10.5 326.2Q11.0 312.6 9.9 299.7Q8.9 286.8 9.0 273.3Q9.0 259.8 9.8 246.9Q10.6 233.9 10.5 221.1Q10.5 208.4 10.7 195.9Q11.0 183.3 10.0 169.6Q9.0 155.8 10.0 143.2Q11.0 130.6 10.4 117.8Q9.8 104.9 10.3 91.5Q10.7 78.2 10.3 64.7Q9.9 51.2 10.1 38.6Q10.2 26.0 11.4 22.1Q12.5 18.2 15.2 15.1Q17.9 12.0 22.3 11.4Z',
  back: 'M19.4 4.2Q24.2 1.5 38.4 1.3Q52.6 1.1 65.8 1.8Q79.0 2.4 91.4 2.7Q103.8 3.0 117.2 2.9Q130.7 2.7 144.2 2.0Q157.7 1.2 172.0 2.8Q186.2 4.4 199.0 3.1Q211.8 1.8 226.4 3.4Q240.9 5.0 254.3 3.8Q267.6 2.5 282.0 1.8Q296.3 1.0 309.5 1.5Q322.7 2.1 334.6 1.7Q346.5 1.3 360.8 2.4Q375.0 3.5 380.7 4.4Q386.4 5.2 389.9 9.8Q393.3 14.4 395.3 20.0Q397.4 25.6 396.9 38.5Q396.4 51.4 395.8 63.4Q395.1 75.4 395.4 89.9Q395.7 104.4 396.2 116.7Q396.7 128.9 397.0 142.3Q397.4 155.7 396.7 169.6Q396.1 183.4 397.0 195.3Q397.9 207.2 397.6 220.9Q397.3 234.6 398.0 248.2Q398.7 261.7 397.4 275.4Q396.1 289.0 395.7 300.9Q395.3 312.7 396.7 325.2Q398.1 337.8 397.5 350.6Q397.0 363.4 397.3 378.1Q397.7 392.8 397.5 406.2Q397.3 419.5 396.8 432.2Q396.2 444.9 396.8 457.7Q397.4 470.6 397.1 484.3Q396.8 497.9 397.9 510.2Q399.0 522.5 398.3 534.7Q397.7 546.9 397.6 560.9Q397.5 575.0 396.0 580.6Q394.4 586.2 390.5 590.7Q386.7 595.2 381.5 595.6Q376.4 596.1 362.0 596.9Q347.6 597.7 333.3 597.3Q319.1 596.8 305.9 596.1Q292.8 595.3 279.1 596.7Q265.4 598.2 252.1 597.0Q238.8 595.9 225.9 597.3Q213.0 598.6 198.8 597.7Q184.7 596.8 172.3 597.7Q159.8 598.7 147.0 598.6Q134.1 598.6 119.4 597.6Q104.8 596.6 91.5 597.7Q78.2 598.7 66.1 597.1Q53.9 595.5 39.5 595.8Q25.0 596.1 19.7 594.8Q14.4 593.4 10.5 589.5Q6.6 585.6 4.7 580.5Q2.9 575.4 2.4 561.0Q2.0 546.6 2.3 534.3Q2.6 522.0 3.0 510.2Q3.3 498.4 3.6 484.4Q3.8 470.3 3.7 457.6Q3.5 444.8 2.3 432.2Q1.0 419.6 2.6 406.5Q4.2 393.3 4.3 379.2Q4.3 365.0 3.4 351.3Q2.6 337.5 3.1 324.4Q3.6 311.2 2.3 298.4Q1.1 285.6 1.3 272.8Q1.5 260.0 1.3 246.2Q1.0 232.3 1.2 219.5Q1.5 206.6 1.9 193.3Q2.4 180.1 3.5 168.3Q4.6 156.5 3.1 142.6Q1.5 128.7 1.9 115.8Q2.3 103.0 1.8 90.9Q1.3 78.9 3.3 65.0Q5.2 51.0 4.1 38.0Q3.0 25.0 5.0 19.8Q6.9 14.5 10.7 10.7Q14.5 6.9 19.4 4.2Z',
};

/**
 * Karton izabranog mesta (FZ-03), kao ručno ucrtan list položen preko mape.
 * U luku je stvarna fotografija, a dok je nema, skica kategorije plavim mastilom.
 * Rekonstrukcije i ilustracije su ispod luka, odvojene i označene vrstom.
 * Zatim idu naziv, opis, praktični podaci i dugme „Kako stići” (FZ-11);
 * polja koja mesto nema se ne prikazuju.
 */
@Component({
  imports: [ArchFigure, CoinMark, LaurelIcon, SheetHandle],
  selector: 'app-poi-detail',
  styleUrl: './poi-detail.scss',
  templateUrl: './poi-detail.html',
  host: {
    '[class.is-expanded]': 'expanded()',
    role: 'dialog',
    'aria-modal': 'false',
    '[attr.aria-labelledby]': '"poi-detail-title"',
    '(keydown.escape)': 'closed.emit()',
  },
})
export class PoiDetail {
  /** Jezik interfejsa (FZ-10). */
  protected readonly i18n = inject(LanguageService);

  /** Izabrano mesto. */
  readonly poi = input.required<Poi>();

  /** Kategorija mesta; ako ne postoji u `categories.json`, karton radi i bez nje. */
  readonly category = input<Category | undefined>();

  /**
   * Natpis na dugmetu za zatvaranje. Kada je karton otvoren iz ture, piše kuda se vraća
   * (npr. „← nazad na turu”), da list ture posle zatvaranja ne bude iznenađenje.
   * Bez njega piše „zatvori” na jeziku interfejsa.
   */
  readonly closeLabel = input<string | undefined>(undefined);

  /**
   * Da li karton ima i dugme „×”: kad je otvoren iz ture ili liste, „←” vraća tamo,
   * a „×” zatvara karton i ostavlja mapu (javlja se preko `dismissed`).
   */
  readonly dismissible = input(false);

  /** Javlja klik na „×”. */
  readonly dismissed = output<void>();

  /** Da li je list na telefonu otvoren do kraja (ručica). */
  protected readonly expanded = signal(false);

  /** Javlja da korisnik želi da zatvori karton (dugme „zatvori” ili taster Esc). */
  readonly closed = output<void>();

  /** Naslov kartona; dobija fokus kada se karton otvori, da čitač ekrana pročita naziv mesta. */
  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');

  protected readonly outlines = OUTLINES;

  /** Element kartona; na telefonu je to list koji se skroluje. */
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    // Na telefonu karton prati prst: nizak se vuče sa bilo kog mesta, visok se spušta nadole
    afterNextRender(() => {
      const stop = attachSheetDrag(this.host.nativeElement, {
        canDrag: () => true,
        isExpanded: () => this.expanded(),
        setExpanded: (expanded) => this.expanded.set(expanded),
      });
      this.destroyRef.onDestroy(stop);
    });
    // Novo mesto se uvek prikazuje od vrha kartona
    effect(() => {
      this.poi();
      untracked(() => this.scrollToTop());
    });
    // Spušten karton se ne skroluje, pa se vraća na vrh, da se vide ručica i naziv
    effect(() => {
      if (!this.expanded()) {
        untracked(() => this.scrollToTop());
      }
    });
  }

  /** Vraća sadržaj kartona na vrh. */
  private scrollToTop(): void {
    this.host.nativeElement.scrollTop = 0;
  }

  /** Crtež kategorije za skicu u luku (isti kao na novčiću). */
  protected readonly sketch = computed(
    () => DRAWINGS[this.category()?.icon ?? 'info'] ?? DRAWINGS['info'],
  );

  /** Prva stvarna fotografija mesta (slika bez polja `kind` smatra se fotografijom). */
  protected readonly photo = computed(() =>
    (this.poi().images ?? []).find((img) => (img.kind ?? 'fotografija') === 'fotografija'),
  );

  /** Rekonstrukcije i ilustracije, sa natpisom za oznaku. */
  protected readonly drawings = computed(() =>
    (this.poi().images ?? [])
      .filter((img) => img.kind === 'rekonstrukcija' || img.kind === 'ilustracija')
      .map((img) => ({ img, label: DRAWING_LABELS[img.kind as 'rekonstrukcija' | 'ilustracija'] })),
  );

  /** Omiljena mesta (FZ-14). */
  protected readonly favorites = inject(FavoritesService);

  /** Da li je ovo mesto sačuvano lovorovim vencem. */
  protected readonly isSaved = computed(() => this.favorites.ids().has(this.poi().id));

  /** Da li je link upravo kopiran (natpis dugmeta „Podeli” se nakratko menja). */
  protected readonly copied = signal(false);

  /**
   * Deli link do mesta (FZ-15). Na telefonu otvara sistemski meni za deljenje
   * (Viber, WhatsApp, poruke…); gde ga nema, kopira link i to kratko potvrdi na dugmetu.
   */
  protected async share(): Promise<void> {
    const poi = this.poi();
    const url = placeUrl(location.origin, poi.id);
    const name = this.i18n.text(poi.name);
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: name, text: this.i18n.t('shareText', { name }), url });
      } catch {
        // Korisnik je zatvorio meni za deljenje; ništa ne treba raditi
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2500);
    } catch {
      // Bez pristupa memoriji za kopiranje: link se prikaže da ga korisnik sam kopira
      window.prompt(this.i18n.t('share'), url);
    }
  }

  /** Link do navigacije u Google mapama (FZ-11). */
  protected readonly directions = computed(() => directionsUrl(this.poi().lat, this.poi().lng));

  /** Da li mesto ima bar jedan praktičan podatak (adresa, radno vreme, ulaznica). */
  protected readonly hasFacts = computed(() => {
    const p = this.poi();
    return Boolean(p.address || p.openingHours || p.ticket);
  });

  /**
   * Stavlja fokus na naslov; mapa ga poziva svaki put kada korisnik izabere mesto.
   * Karton se pri tome ne pomera, da na telefonu ručica i zaglavlje ne odu van ekrana.
   */
  focusTitle(): void {
    this.title().nativeElement.focus({ preventScroll: true });
  }
}
