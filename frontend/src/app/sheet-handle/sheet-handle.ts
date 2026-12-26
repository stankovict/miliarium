import { Component, inject, model } from '@angular/core';
import { LanguageService } from '../i18n/language.service';

/**
 * Ručica na vrhu lista na telefonu (karton, ture, „U blizini”): dodir otvara ceo list
 * ili ga spušta na nisku visinu, da se vidi mapa. Povlačenje ručice (i lista) prstom
 * radi `attachSheetDrag` iz `sheet-swipe.ts`. Na računaru se ne prikazuje (vidi styles.scss).
 */
@Component({
  selector: 'app-sheet-handle',
  template: `
    <button
      type="button"
      class="sheet-handle"
      [attr.aria-expanded]="expanded()"
      [attr.aria-label]="i18n.t(expanded() ? 'collapseSheet' : 'expandSheet')"
      (click)="toggle()"
    >
      <span class="sheet-handle__bar"></span>
    </button>
  `,
})
export class SheetHandle {
  /** Jezik interfejsa (FZ-10). */
  protected readonly i18n = inject(LanguageService);

  /** Da li je list otvoren do kraja; dvosmerno vezano sa listom. */
  readonly expanded = model(false);

  /** Dodir menja stanje: nisko ↔ visoko. */
  protected toggle(): void {
    this.expanded.set(!this.expanded());
  }
}
