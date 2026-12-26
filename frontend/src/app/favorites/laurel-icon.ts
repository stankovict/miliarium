import { Component } from '@angular/core';
import { laurelIconLeaves, laurelStems } from './laurel';

/** Geometrija male ikonice (24 × 24), izračunata jednom. */
const LISTOVI = laurelIconLeaves(12, 11, 7.5, 3);
const GRANE = laurelStems(12, 11, 7.5);

/**
 * Mala ikonica lovorovog venca (FZ-14), za dugme „Sačuvaj” i listu sačuvanih mesta.
 * Boja je `currentColor`, pa prati boju teksta oko nje.
 */
@Component({
  selector: 'app-laurel-icon',
  template: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path class="stem" [attr.d]="stems" />
      @for (leaf of leaves; track $index) {
        <ellipse
          [attr.cx]="leaf.x"
          [attr.cy]="leaf.y"
          rx="2.5"
          ry="1.15"
          [attr.transform]="'rotate(' + leaf.angle + ' ' + leaf.x + ' ' + leaf.y + ')'"
        />
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      width: 1.125em;
      height: 1.125em;
      vertical-align: -0.2em;
    }

    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }

    .stem {
      fill: none;
      stroke: currentColor;
      stroke-width: 0.9;
      stroke-linecap: round;
    }

    ellipse {
      fill: currentColor;
    }
  `,
})
export class LaurelIcon {
  protected readonly leaves = LISTOVI;
  protected readonly stems = GRANE;
}
