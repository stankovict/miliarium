import { Component, computed, inject, input } from '@angular/core';
import { LanguageService } from '../i18n/language.service';
import { Emperor, Poi, Tour } from '../models/content';
import { stopsLabel, toRoman } from '../tour-panel/tour-format';
import { RomanCoin } from './roman-coin';
import { TreasuryService, coinKey } from './treasury.service';

/** Jedan novčić u albumu: osvojen ili prazan otisak, sa nazivom stanice ispod. */
interface Slot {
  key: string;
  center: string;
  earned: boolean;
  label: string;
}

/** Zbirka jednog cara: njegovi novčići, zlatnik i opis napretka. */
interface Collection {
  emperor: Emperor;
  slots: Slot[];
  complete: boolean;
  note: string;
}

/** Koliko praznih otisaka ima car bez ture. */
const OTISAKA_BEZ_TURE = 3;

/**
 * Album riznice (FZ-19): po jedna zbirka za svakog cara. Osvojeni novčići su od metala,
 * neosvojeni su prazni otisci, a kompletna zbirka dobija carski zlatnik.
 * Car bez ture ima prazne otiske, da se vidi šta još čeka.
 */
@Component({
  imports: [RomanCoin],
  selector: 'app-treasury',
  styleUrl: './treasury.scss',
  template: `
    @for (c of collections(); track c.emperor.id) {
      <section class="coll">
        <h3 class="coll__name">
          {{ i18n.text(c.emperor.name) }} <small>{{ c.emperor.reign }}</small>
        </h3>
        <ul class="coll__slots">
          @for (slot of c.slots; track slot.key) {
            <li>
              <app-roman-coin
                [size]="60"
                [metal]="c.emperor.metal"
                [center]="slot.center"
                [legend]="c.emperor.legend"
                [earned]="slot.earned"
                [seed]="slot.key"
              />
              <span>{{ slot.label }}</span>
            </li>
          }
          <li class="coll__gold" [class.is-won]="c.complete">
            <app-roman-coin
              [size]="70"
              metal="gold"
              [center]="c.complete ? c.emperor.initial : '★'"
              [legend]="c.emperor.legend"
              [earned]="c.complete"
              [seed]="c.emperor.id + '-zlatnik'"
            />
            <span>{{ i18n.t('goldCoin') }}</span>
          </li>
        </ul>
        <p class="coll__note">{{ c.note }}</p>
      </section>
    }
  `,
})
export class Treasury {
  /** Jezik interfejsa (FZ-10). */
  protected readonly i18n = inject(LanguageService);

  /** Sve ture. */
  readonly tours = input.required<readonly Tour[]>();

  /** Sva mesta, za nazive stanica. */
  readonly pois = input.required<readonly Poi[]>();

  /** Svi carevi, redom kojim se prikazuju. */
  readonly emperors = input.required<readonly Emperor[]>();

  private readonly treasury = inject(TreasuryService);

  protected readonly collections = computed<Collection[]>(() => {
    this.treasury.earned();
    const lang = this.i18n.lang();
    const names = new Map(this.pois().map((p) => [p.id, this.i18n.text(p.name)]));
    return this.emperors().map((emperor) => {
      const tour = this.tours().find((t) => t.emperorId === emperor.id);
      if (!tour) {
        const slots = Array.from({ length: OTISAKA_BEZ_TURE }, (_, i) => ({
          key: `${emperor.id}-${i}`,
          center: toRoman(i + 1),
          earned: false,
          label: '',
        }));
        return { emperor, slots, complete: false, note: this.i18n.t('noTourYet') };
      }
      const slots = tour.poiIds.map((poiId, i) => ({
        key: coinKey(tour.id, poiId),
        center: toRoman(i + 1),
        earned: this.treasury.has(tour.id, poiId),
        label: names.get(poiId) ?? '',
      }));
      const n = slots.filter((s) => s.earned).length;
      const complete = n === slots.length;
      const note = complete
        ? this.i18n.t('collectionDone')
        : this.i18n.t('coinsProgress', {
            n,
            total: slots.length,
            left: stopsLabel(slots.length - n, lang),
          });
      return { emperor, slots, complete, note };
    });
  });
}
