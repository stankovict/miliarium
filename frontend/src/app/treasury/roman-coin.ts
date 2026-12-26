import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { CoinMetal } from '../models/content';
import { coinSvg, imprintSvg } from './coin-art';

/**
 * Rimski novčić iz zbirke (FZ-18): osvojen (metal, natpis po obodu) ili prazan otisak.
 * Crtež pravi `coin-art.ts`; Angular inače briše SVG ubačen kao HTML, a ovde ga dozvoljavamo,
 * jer ga pravi naš kod, a tekst iz JSON-a je zaštićen (escapeXml).
 */
@Component({
  selector: 'app-roman-coin',
  template: `<span class="coin-art" [innerHTML]="markup()"></span>`,
  styles: `
    :host,
    .coin-art {
      display: inline-block;
      line-height: 0;
    }

    .coin-art {
      filter: drop-shadow(0 2px 2px rgb(40 25 10 / 30%));
    }
  `,
})
export class RomanCoin {
  /** Veličina u pikselima. */
  readonly size = input(48);

  /** Metal novčića. */
  readonly metal = input<CoinMetal>('bronze');

  /** Rimski broj stanice ili slovo cara. */
  readonly center = input('');

  /** Natpis po obodu (vidi se od 40 px naviše). */
  readonly legend = input<string | undefined>();

  /** Da li je novčić osvojen; ako nije, crta se prazan otisak. */
  readonly earned = input(true);

  /** Seme nepravilnog oblika; isto seme uvek daje isti novčić. */
  readonly seed = input('novcic');

  private readonly sanitizer = inject(DomSanitizer);

  protected readonly markup = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(
      this.earned()
        ? coinSvg({
            size: this.size(),
            metal: this.metal(),
            center: this.center(),
            legend: this.legend(),
            seed: this.seed(),
          })
        : imprintSvg(this.size(), this.center(), this.seed()),
    ),
  );
}
