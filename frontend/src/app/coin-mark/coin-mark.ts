import { Component, computed, input } from '@angular/core';
import { DRAWINGS, FALLBACK_COLOR, shade } from '../map-view/poi-icon';
import { Category } from '../models/content';

/** Brojač za jedinstvene id-jeve prelaza boje. */
let nextId = 0;

/**
 * Mali novčić kategorije, isti kao marker na mapi (boja, reljef, utisnut crtež).
 * Služi u ključu karte i kartonu mesta, da se kategorija svuda prepozna isto.
 */
@Component({
  selector: 'app-coin-mark',
  template: `<svg
    [attr.width]="size()"
    [attr.height]="size()"
    viewBox="0 0 40 40"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <radialGradient [attr.id]="gradientId" cx="35%" cy="30%" r="75%">
        <stop offset="0" [attr.stop-color]="light()" />
        <stop offset="0.55" [attr.stop-color]="color()" />
        <stop offset="1" [attr.stop-color]="dark()" />
      </radialGradient>
    </defs>
    <circle
      cx="20"
      cy="20"
      r="18.5"
      [attr.fill]="'url(#' + gradientId + ')'"
      [attr.stroke]="edge()"
      stroke-width="1.2"
    />
    <path
      [attr.d]="drawing()"
      transform="translate(8.6 8.2) scale(0.95)"
      fill="none"
      stroke="#fbf5e8"
      stroke-width="2.2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>`,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      filter: drop-shadow(0.5px 1.5px 1px rgb(58 42 24 / 40%));
    }
  `,
})
export class CoinMark {
  /** Kategorija čiji se novčić crta; bez nje se crta kamen sa slovom „i”. */
  readonly category = input<Category | undefined>();

  /** Prečnik novčića u pikselima. */
  readonly size = input(22);

  protected readonly color = computed(() => {
    const c = this.category()?.color ?? '';
    return /^#[0-9a-f]{6}$/i.test(c) ? c : FALLBACK_COLOR;
  });
  protected readonly light = computed(() => shade(this.color(), 0.35));
  protected readonly dark = computed(() => shade(this.color(), -0.35));
  protected readonly edge = computed(() => shade(this.color(), -0.55));
  protected readonly drawing = computed(
    () => DRAWINGS[this.category()?.icon ?? 'info'] ?? DRAWINGS['info'],
  );
  /**
   * Jedinstven id prelaza boje za svaki novčić. Isti id na dva mesta bi zbunio pregledač:
   * novčić bi uzeo prelaz iz drugog, možda skrivenog elementa i ostao bez boje.
   */
  protected readonly gradientId = `coin-mark-${nextId++}`;
}
