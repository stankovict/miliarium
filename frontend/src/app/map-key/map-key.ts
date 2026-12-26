import { Component, inject, input, output } from '@angular/core';
import { CoinMark } from '../coin-mark/coin-mark';
import { LanguageService } from '../i18n/language.service';
import { Category } from '../models/content';

/** Red ključa: kategorija i broj mesta u njoj. */
export interface KeyItem {
  category: Category;
  count: number;
}

/** Obris lista ključa, ručno ucrtan (polje 300 × 200, razvlači se na veličinu ključa). */
const KEY_FRAME =
  'M16.3 4.1Q21.3 3.3 33.0 2.0Q44.8 0.8 56.2 1.3Q67.5 1.8 79.3 1.3Q91.0 0.9 102.3 1.4Q113.6 1.8 125.5 1.8Q137.3 1.9 148.9 1.3Q160.4 0.8 173.2 1.3Q186.1 1.8 197.6 2.2Q209.1 2.7 220.7 1.7Q232.3 0.7 244.8 1.5Q257.2 2.3 268.6 2.0Q280.0 1.7 284.6 3.0Q289.1 4.2 292.7 7.4Q296.3 10.6 297.0 15.7Q297.6 20.8 297.6 31.9Q297.6 43.1 298.0 54.1Q298.5 65.2 297.6 76.8Q296.8 88.5 297.7 100.1Q298.7 111.7 298.2 123.2Q297.8 134.7 297.4 145.4Q297.0 156.2 297.4 168.1Q297.7 180.0 296.9 184.6Q296.1 189.3 292.4 192.2Q288.7 195.1 283.8 196.0Q278.8 196.8 266.9 197.1Q255.0 197.3 244.0 198.1Q232.9 199.0 220.8 198.3Q208.6 197.6 196.7 197.5Q184.8 197.4 173.7 197.8Q162.7 198.1 150.1 197.5Q137.5 196.8 126.4 197.7Q115.4 198.6 103.6 197.9Q91.9 197.2 79.7 198.2Q67.4 199.3 55.7 199.3Q43.9 199.3 32.0 198.4Q20.0 197.4 15.3 196.9Q10.6 196.3 7.8 192.5Q5.1 188.6 3.4 183.6Q1.7 178.6 2.3 168.1Q2.9 157.7 3.2 146.5Q3.4 135.2 3.4 123.4Q3.3 111.5 3.4 100.4Q3.5 89.3 2.5 78.2Q1.5 67.1 1.6 54.5Q1.6 41.9 2.2 31.0Q2.8 20.0 3.6 15.5Q4.5 11.0 7.9 8.0Q11.3 4.9 16.3 4.1Z';

/**
 * Ključ karte: mali zakošen list sa novčićima kategorija i objašnjenjem antičkih naziva.
 * Klik na kategoriju je sakriva ili prikazuje na mapi (FZ-04).
 * Komponenta samo prikazuje podatke i javlja šta je korisnik uradio; stanje drži mapa.
 */
@Component({
  imports: [CoinMark],
  selector: 'app-map-key',
  styleUrl: './map-key.scss',
  templateUrl: './map-key.html',
})
export class MapKey {
  /** Jezik interfejsa (FZ-10). */
  protected readonly i18n = inject(LanguageService);

  /** Kategorije koje imaju bar jedno mesto. */
  readonly items = input.required<readonly KeyItem[]>();

  /** Oznake isključenih kategorija. */
  readonly hiddenCategories = input.required<ReadonlySet<string>>();

  /** Da li je ključ otvoren (na telefonu je podrazumevano zatvoren). */
  readonly open = input(true);

  /** Korisnik je uključio ili isključio kategoriju. */
  readonly toggleCategory = output<string>();

  /** Korisnik želi da vidi sve kategorije. */
  readonly showAll = output<void>();

  /** Korisnik je otvorio ili zatvorio ključ. */
  readonly openChange = output<boolean>();

  protected readonly frame = KEY_FRAME;

  /** Javlja da li je ključ otvoren posle klika na naslov. */
  protected onToggle(event: Event): void {
    this.openChange.emit((event.target as HTMLDetailsElement).open);
  }
}
