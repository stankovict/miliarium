import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { LanguageService } from '../i18n/language.service';
import { Poi } from '../models/content';
import { PlaceSearch } from '../place-search/place-search';

/** Trajanje sklapanja i rasklapanja kartuše u milisekundama (isto kao u styles.scss), sa malom rezervom. */
const TRAJANJE_SKLAPANJA = 380;

/**
 * Obrisi kartuše, nacrtani kao ručno ucrtan okvir zaobljenih uglova
 * (polje 400 × 300, razvlači se na veličinu zaglavlja).
 */
const CARTOUCHE = {
  front:
    'M17.1 3.7Q21.8 2.2 35.3 2.0Q48.8 1.9 60.8 2.1Q72.9 2.3 85.1 2.2Q97.3 2.0 110.7 2.5Q124.1 2.9 136.0 2.2Q147.8 1.4 160.6 2.2Q173.3 3.0 186.9 1.8Q200.6 0.5 213.8 2.0Q227.0 3.5 239.2 2.9Q251.3 2.4 263.3 1.4Q275.2 0.4 288.5 0.5Q301.8 0.6 314.0 0.9Q326.2 1.2 338.6 1.5Q351.1 1.9 364.5 2.0Q378.0 2.1 383.2 3.1Q388.3 4.1 391.8 8.0Q395.4 12.0 396.9 17.0Q398.4 22.0 398.5 34.7Q398.5 47.5 397.9 61.1Q397.3 74.8 398.4 87.3Q399.6 99.9 399.1 111.8Q398.7 123.8 397.9 136.6Q397.1 149.3 396.9 162.9Q396.6 176.5 397.2 189.4Q397.7 202.3 397.7 215.3Q397.6 228.3 398.4 239.5Q399.1 250.8 398.3 264.4Q397.4 278.0 396.7 283.2Q396.0 288.4 392.0 291.8Q388.0 295.3 383.8 296.5Q379.5 297.7 365.4 298.0Q351.2 298.4 339.6 297.8Q328.0 297.3 314.2 297.4Q300.4 297.5 289.1 298.1Q277.8 298.8 263.7 298.0Q249.6 297.2 236.9 296.9Q224.2 296.6 212.6 296.8Q201.0 297.0 187.9 297.4Q174.8 297.8 161.5 298.3Q148.2 298.7 135.3 298.6Q122.5 298.5 109.8 298.1Q97.1 297.7 84.5 297.5Q71.9 297.3 60.4 298.1Q48.9 299.0 35.5 298.3Q22.0 297.6 16.8 296.8Q11.6 296.0 8.4 291.8Q5.2 287.7 3.4 283.4Q1.7 279.1 2.1 265.1Q2.5 251.1 3.0 238.5Q3.6 225.9 2.4 214.0Q1.2 202.1 1.3 188.5Q1.5 174.9 1.0 161.8Q0.6 148.7 1.4 136.1Q2.3 123.6 2.3 111.0Q2.3 98.4 2.1 86.5Q1.9 74.7 1.9 61.3Q1.9 47.8 1.6 34.9Q1.3 22.0 3.3 17.2Q5.2 12.3 8.8 8.8Q12.3 5.3 17.1 3.7Z',
  inner:
    'M20.7 10.3Q25.0 9.8 36.8 9.0Q48.5 8.3 61.7 9.2Q74.9 10.1 86.8 10.1Q98.7 10.1 112.1 9.7Q125.5 9.2 137.5 8.6Q149.5 8.0 161.6 9.1Q173.8 10.1 186.6 9.8Q199.4 9.5 212.0 9.6Q224.6 9.8 237.5 9.1Q250.5 8.5 262.6 9.0Q274.6 9.5 287.1 8.9Q299.5 8.3 312.7 9.1Q325.9 9.8 338.5 9.2Q351.1 8.5 363.6 8.4Q376.0 8.4 379.6 9.9Q383.3 11.4 385.8 14.1Q388.4 16.8 389.4 20.4Q390.4 23.9 390.2 36.1Q389.9 48.4 390.3 61.5Q390.7 74.6 390.4 86.9Q390.1 99.3 391.0 112.6Q391.9 126.0 391.7 138.2Q391.4 150.5 391.3 162.4Q391.2 174.3 390.5 186.8Q389.9 199.2 390.9 212.7Q392.0 226.1 392.0 237.9Q392.1 249.7 391.7 262.8Q391.2 276.0 390.1 279.7Q389.0 283.5 386.3 286.4Q383.7 289.3 379.6 290.7Q375.6 292.2 362.7 291.7Q349.8 291.1 338.1 291.5Q326.3 292.0 313.7 291.7Q301.1 291.5 288.6 291.7Q276.1 292.0 263.0 291.7Q249.9 291.4 238.0 291.7Q226.1 291.9 213.0 291.8Q199.8 291.7 187.8 291.4Q175.7 291.2 162.9 290.9Q150.0 290.7 137.4 291.0Q124.8 291.3 111.6 291.3Q98.4 291.3 86.9 291.6Q75.5 291.9 62.6 291.3Q49.7 290.7 36.8 291.0Q24.0 291.3 20.2 290.2Q16.4 289.1 13.8 286.3Q11.1 283.5 10.4 279.2Q9.8 275.0 9.7 262.3Q9.6 249.7 9.4 237.6Q9.2 225.6 8.8 213.2Q8.4 200.9 8.7 188.2Q9.0 175.5 9.5 162.4Q10.0 149.4 8.9 136.9Q7.8 124.3 8.6 111.6Q9.4 98.9 8.8 87.1Q8.2 75.4 8.8 62.2Q9.4 49.1 8.9 36.5Q8.4 24.0 9.8 20.3Q11.2 16.6 13.8 13.7Q16.4 10.8 20.7 10.3Z',
  back: 'M16.6 3.6Q20.7 1.7 34.7 2.8Q48.8 3.8 61.7 2.7Q74.5 1.5 86.6 1.3Q98.7 1.2 110.4 1.6Q122.1 2.0 136.4 2.8Q150.6 3.5 163.1 3.8Q175.5 4.0 187.3 2.3Q199.0 0.5 212.1 0.8Q225.2 1.0 237.4 1.3Q249.6 1.6 263.2 1.8Q276.8 2.0 288.9 2.7Q300.9 3.5 315.1 2.6Q329.3 1.8 340.0 0.9Q350.7 -0.1 364.4 0.5Q378.0 1.0 382.7 3.4Q387.4 5.7 391.6 8.7Q395.8 11.7 397.1 16.4Q398.3 21.2 398.8 33.3Q399.3 45.5 397.8 59.2Q396.4 73.0 396.2 86.6Q395.9 100.3 396.4 111.5Q396.8 122.8 396.4 136.7Q396.0 150.6 396.9 163.4Q397.8 176.2 398.2 189.4Q398.7 202.6 399.3 215.1Q400.0 227.6 398.3 240.0Q396.7 252.3 396.9 265.1Q397.2 278.0 395.7 282.7Q394.2 287.4 391.1 291.3Q388.0 295.3 383.5 295.9Q378.9 296.6 365.3 297.0Q351.6 297.3 339.8 297.7Q328.0 298.1 315.1 298.6Q302.2 299.1 289.0 299.2Q275.8 299.3 264.2 297.7Q252.6 296.2 240.0 297.6Q227.3 299.0 212.9 298.4Q198.4 297.8 186.7 298.8Q175.1 299.8 161.9 299.1Q148.6 298.3 137.0 298.8Q125.4 299.3 112.8 298.6Q100.2 297.8 86.9 297.3Q73.5 296.7 61.0 298.1Q48.4 299.4 35.2 298.9Q22.0 298.4 16.9 297.1Q11.7 295.8 8.5 291.7Q5.3 287.6 4.5 283.9Q3.8 280.1 3.9 266.3Q4.1 252.6 3.7 239.3Q3.3 226.0 3.5 214.4Q3.8 202.8 2.6 188.3Q1.3 173.8 1.5 162.0Q1.7 150.2 2.5 137.3Q3.2 124.3 1.6 112.3Q-0.1 100.2 0.0 87.3Q0.1 74.5 0.3 60.7Q0.6 46.9 0.9 34.4Q1.2 22.0 3.4 17.2Q5.5 12.5 9.0 9.0Q12.5 5.5 16.6 3.6Z',
};

/**
 * Zaglavlje aplikacije kao kartuša sa starog atlasa: naziv Miliarium sa verzijom 1.1 „Probus”, naslov SIRMIVM
 * (rimskim slovima, V umesto U), koordinate centra prikaza, pretraga (FZ-05) i dugmad „Ture” (FZ-07) i „U blizini” (FZ-13).
 * Gore desno je izbor jezika SR · EN (FZ-10). Na telefonu kartuša može da se sklopi
 * na gornji red i naslov (iste širine), da se vidi više mape.
 * Preko ugla je logo Miliarium, rimski novčić sa slovom M, isti kao ikonica aplikacije.
 */
@Component({
  imports: [PlaceSearch],
  selector: 'app-masthead',
  styleUrl: './masthead.scss',
  templateUrl: './masthead.html',
})
export class Masthead {
  /** Jezik interfejsa i izbor jezika (FZ-10). */
  protected readonly i18n = inject(LanguageService);

  /** Sva mesta, za pretragu. */
  readonly pois = input.required<readonly Poi[]>();

  /** Koordinate centra prikaza, već formatirane (npr. 44°58′35″ SGŠ · 19°36′44″ IGD). */
  readonly coords = input('');

  /** Da li postoji bar jedna tura; bez tura se dugme „Ture” ne prikazuje. */
  readonly toursAvailable = input(false);

  /** Da li je list sa turama otvoren (za izgled dugmeta i čitač ekrana). */
  readonly toursOpen = input(false);

  /** Javlja klik na dugme „Ture”. */
  readonly toursToggle = output<void>();

  /** Da li je list „U blizini” otvoren (za izgled dugmeta i čitač ekrana). */
  readonly nearbyOpen = input(false);

  /** Javlja klik na dugme „U blizini” (FZ-13). */
  readonly nearbyToggle = output<void>();

  /** Javlja mesto izabrano u pretrazi. */
  readonly picked = output<Poi>();

  protected readonly cartouche = CARTOUCHE;

  /**
   * Da li kartušu treba sklopiti sama od sebe: na telefonu, dok je otvoren neki list,
   * da mapa dobije više mesta. Kad se list zatvori, kartuša se opet raširi.
   */
  readonly folded = input(false);

  /** Izbor korisnika (dugme sa strelicom); `undefined` znači da odlučuje `folded`. */
  private readonly userChoice = signal<boolean | undefined>(undefined);

  /** Da li je kartuša sklopljena na naslov. */
  protected readonly collapsed = computed(() => this.userChoice() ?? this.folded());

  /**
   * Da li se sadržaj ispod naslova seče na ivici: dok je sklopljen i dok traje sklapanje
   * ili rasklapanje. Raširena kartuša ne seče, da spisak pretrage može da izađe ispod nje.
   */
  protected readonly clipped = signal(false);

  /** Tajmer koji posle animacije ukida sečenje. */
  private clipTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    // Kad se list otvori ili zatvori, kartuša ponovo prati to, a ne raniji klik na strelicu
    effect(() => {
      this.folded();
      untracked(() => this.userChoice.set(undefined));
    });
    // Za vreme animacije sadržaj se seče; posle nje samo ako je kartuša sklopljena
    let previous: boolean | undefined;
    effect(() => {
      const collapsed = this.collapsed();
      untracked(() => {
        clearTimeout(this.clipTimer);
        if (previous === undefined || previous === collapsed) {
          this.clipped.set(collapsed);
        } else {
          this.clipped.set(true);
          this.clipTimer = setTimeout(() => this.clipped.set(this.collapsed()), TRAJANJE_SKLAPANJA);
        }
        previous = collapsed;
      });
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.clipTimer));
  }

  /** Dugme sa strelicom: sklapa ili rasklapa kartušu. */
  protected toggleCollapsed(): void {
    this.userChoice.set(!this.collapsed());
  }
}
