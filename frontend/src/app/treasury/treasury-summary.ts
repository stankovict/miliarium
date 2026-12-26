import { Component, computed, inject, input, output } from '@angular/core';
import { LanguageService } from '../i18n/language.service';
import { Emperor, Tour } from '../models/content';
import { RomanCoin } from './roman-coin';
import { TreasuryService } from './treasury.service';

/** Mali novčić za prikaz u redu riznice. */
interface MiniCoin {
  key: string;
  metal: Emperor['metal'];
  center: string;
}

/**
 * Red „Riznica” na vrhu liste tura (FZ-19): koliko je novčića osvojeno od ukupno,
 * sa poslednjim osvojenim novčićima desno. Klik otvara album.
 */
@Component({
  imports: [RomanCoin],
  selector: 'app-treasury-summary',
  styleUrl: './treasury-summary.scss',
  template: `
    <button type="button" class="summary" (click)="open.emit()">
      <app-roman-coin
        [size]="44"
        metal="gold"
        center="M"
        [earned]="earnedCount() > 0"
        seed="riznica"
      />
      <span class="summary__text">
        <span class="summary__title">{{ i18n.t('treasury') }}</span>
        <span class="summary__count">{{
          i18n.t('coinsOf', { n: earnedCount(), total: totalCount() })
        }}</span>
      </span>
      <span class="summary__minis" aria-hidden="true">
        @for (coin of minis(); track coin.key) {
          <app-roman-coin
            [size]="28"
            [metal]="coin.metal"
            [center]="coin.center"
            [seed]="coin.key"
          />
        }
      </span>
    </button>
  `,
})
export class TreasurySummary {
  /** Jezik interfejsa (FZ-10). */
  protected readonly i18n = inject(LanguageService);

  /** Sve ture. */
  readonly tours = input.required<readonly Tour[]>();

  /** Svi carevi. */
  readonly emperors = input.required<readonly Emperor[]>();

  /** Javlja klik na red, da se otvori album. */
  readonly open = output<void>();

  private readonly treasury = inject(TreasuryService);

  /** Ture koje su zbirke novčića (imaju cara). */
  private readonly collections = computed(() => {
    const ids = new Set(this.emperors().map((e) => e.id));
    return this.tours().filter((t) => t.emperorId && ids.has(t.emperorId));
  });

  protected readonly totalCount = computed(() =>
    this.collections().reduce((sum, t) => sum + t.poiIds.length, 0),
  );

  protected readonly earnedCount = computed(() => {
    this.treasury.earned();
    return this.collections().reduce((sum, t) => sum + this.treasury.countFor(t), 0);
  });

  /** Poslednja tri osvojena novčića, za mali prikaz desno. */
  protected readonly minis = computed<MiniCoin[]>(() => {
    const tours = new Map(this.collections().map((t) => [t.id, t]));
    const emperors = new Map(this.emperors().map((e) => [e.id, e]));
    return this.treasury
      .earned()
      .map((key) => {
        const [tourId, poiId] = key.split(':');
        const tour = tours.get(tourId);
        const emperor = tour?.emperorId ? emperors.get(tour.emperorId) : undefined;
        return tour && emperor
          ? { key, metal: emperor.metal, center: String(tour.poiIds.indexOf(poiId) + 1) }
          : undefined;
      })
      .filter((coin): coin is MiniCoin => coin !== undefined)
      .slice(-3);
  });
}
