import { Component } from '@angular/core';

/**
 * Zajednički „materijali” za listove papira (kartuša, ključ karte, karton):
 * prelaz svetla preko papira i okera i fino zrno papira.
 * Definišu se jednom na stranici, a listovi ih koriste preko `url(#...)`.
 */
@Component({
  selector: 'app-material-defs',
  template: `<svg width="0" height="0" aria-hidden="true" focusable="false">
    <defs>
      <!-- Papir: svetliji gore levo, topliji i tamniji dole desno, kao list pod lampom -->
      <linearGradient id="paper-fill" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fdf9f0" />
        <stop offset="0.55" stop-color="#f5ecda" />
        <stop offset="1" stop-color="#e9dbbf" />
      </linearGradient>
      <!-- Oker list ispod: isti pravac svetla -->
      <linearGradient id="ochre-fill" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#e8b85a" />
        <stop offset="0.6" stop-color="#cf952c" />
        <stop offset="1" stop-color="#a8721b" />
      </linearGradient>
      <!-- Zrno papira: sitne tamne i svetle tačkice preko prelaza -->
      <filter id="paper-grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.9"
          numOctaves="2"
          seed="4"
          result="noise"
        />
        <feColorMatrix
          in="noise"
          values="0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0 0.15  0 0 0 0.75 -0.33"
          result="specks"
        />
        <feComposite in="specks" in2="SourceGraphic" operator="in" result="grain" />
        <feMerge>
          <feMergeNode in="SourceGraphic" />
          <feMergeNode in="grain" />
        </feMerge>
      </filter>
    </defs>
  </svg>`,
  styles: `
    :host {
      position: absolute;
      width: 0;
      height: 0;
      overflow: hidden;
    }
  `,
})
export class MaterialDefs {}
