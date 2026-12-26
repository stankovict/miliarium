import { Component, computed, inject, input, output, signal } from '@angular/core';
import { LanguageService } from '../i18n/language.service';
import { Poi } from '../models/content';
import { searchPois } from './search';

/** Najviše rezultata u listi, da lista ne prekrije mapu. */
const MAX_REZULTATA = 8;

/**
 * Polje za pretragu mesta po nazivu (FZ-05).
 * Dok korisnik kuca, ispod polja se prikazuju mesta čiji naziv sadrži uneti tekst.
 * Izbor (klik, ili strelice pa Enter) javlja izabrano mesto i prazni polje.
 * Radi po ARIA obrascu „combobox”, pa ga čitači ekrana i tastatura razumeju.
 */
@Component({
  imports: [],
  selector: 'app-place-search',
  styleUrl: './place-search.scss',
  templateUrl: './place-search.html',
})
export class PlaceSearch {
  /** Jezik interfejsa (FZ-10). */
  protected readonly i18n = inject(LanguageService);

  /** Sva mesta među kojima se traži. */
  readonly pois = input.required<readonly Poi[]>();

  /** Javlja mesto koje je korisnik izabrao. */
  readonly picked = output<Poi>();

  /** Trenutni tekst u polju. */
  protected readonly query = signal('');

  /** Redni broj istaknutog rezultata (strelice gore/dole); -1 = nijedan. */
  protected readonly activeIndex = signal(-1);

  /** Mesta čiji naziv sadrži uneti tekst. */
  protected readonly results = computed(() =>
    searchPois(this.pois(), this.query(), this.i18n.lang()).slice(0, MAX_REZULTATA),
  );

  /** Lista je otvorena kada u polju ima teksta. */
  protected readonly open = computed(() => this.query().trim().length > 0);

  /** Pamti uneti tekst i poništava istaknuti rezultat. */
  protected onInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.activeIndex.set(-1);
  }

  /** Strelice pomeraju istaknuti rezultat, Enter bira, Esc prazni polje. */
  protected onKeydown(event: KeyboardEvent): void {
    const count = this.results().length;
    switch (event.key) {
      case 'ArrowDown':
        if (count > 0) {
          event.preventDefault();
          this.activeIndex.set((this.activeIndex() + 1) % count);
        }
        break;
      case 'ArrowUp':
        if (count > 0) {
          event.preventDefault();
          this.activeIndex.set((this.activeIndex() - 1 + count) % count);
        }
        break;
      case 'Enter': {
        const chosen = this.results().at(Math.max(this.activeIndex(), 0));
        if (chosen) {
          event.preventDefault();
          this.choose(chosen);
        }
        break;
      }
      case 'Escape':
        if (this.query()) {
          event.preventDefault();
          event.stopPropagation();
          this.clear();
        }
        break;
    }
  }

  /** Javlja izabrano mesto i prazni polje. */
  protected choose(poi: Poi): void {
    this.picked.emit(poi);
    this.clear();
  }

  /** Prazni polje i zatvara listu. */
  private clear(): void {
    this.query.set('');
    this.activeIndex.set(-1);
  }
}
