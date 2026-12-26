import { Component, inject, input } from '@angular/core';
import { LanguageService } from '../i18n/language.service';
import { PoiImage } from '../models/content';

/** Ručno ucrtan obris luka (polje 340 × 255, razvlači se na veličinu luka). */
const ARCH =
  'M-0.6 171.0Q-0.6 171.0 0.6 156.0Q1.8 140.9 5.6 126.1Q9.3 111.3 16.6 97.8Q23.9 84.4 32.0 72.5Q40.1 60.6 50.4 50.2Q60.6 39.8 72.5 31.6Q84.3 23.5 97.6 16.6Q111.0 9.7 125.2 5.9Q139.4 2.1 154.6 1.5Q169.8 0.9 184.5 1.3Q199.3 1.7 213.4 6.5Q227.6 11.3 240.8 17.2Q254.0 23.0 266.5 31.6Q279.0 40.1 289.4 50.6Q299.9 61.1 308.5 73.2Q317.2 85.3 323.9 98.7Q330.6 112.0 333.6 125.8Q336.6 139.5 338.8 154.7Q341.0 170.0 340.2 191.2Q339.3 212.5 340.2 233.8Q341.0 255.0 298.0 255.1Q255.0 255.2 212.5 255.3Q170.0 255.5 127.5 255.7Q85.0 255.8 42.5 255.4Q0.0 255.0 -0.2 233.8Q-0.5 212.5 -0.5 191.8Z';

/** CSS maska od obrisa luka; razvlači se na veličinu luka kao i linija. */
const ARCH_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 340 255' preserveAspectRatio='none'><path d='${ARCH}'/></svg>`,
)}")`;

/**
 * Luk u kartonu: stvarna fotografija mesta (bez natpisa o vrsti; natpis imaju samo
 * rekonstrukcije i ilustracije), a dok je nema, skica kategorije plavim mastilom. Ispod luka je autor,
 * licenca i godina fotografije, ili napomena da fotografija još nije dodata.
 */
@Component({
  selector: 'app-arch-figure',
  styleUrl: './arch-figure.scss',
  templateUrl: './arch-figure.html',
})
export class ArchFigure {
  /** Jezik interfejsa (FZ-10). */
  protected readonly i18n = inject(LanguageService);

  /** Fotografija mesta; bez nje se prikazuje skica. */
  readonly photo = input<PoiImage | undefined>();

  /** SVG putanja skice (polje 24 × 24), crtež kategorije. */
  readonly sketch = input('');

  protected readonly arch = ARCH;

  /** Maska iste putanje kao obris, da fotografija tačno popuni luk do linije. */
  protected readonly mask = ARCH_MASK;

  /**
   * Prikazuje fotografiju tek kad se učita, kratkim pretapanjem.
   *
   * @param event događaj učitavanja slike
   */
  protected showLoaded(event: Event): void {
    (event.target as HTMLElement).classList.add('is-loaded');
  }
}
