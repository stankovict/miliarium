import { Component, inject, model } from '@angular/core';
import { LanguageService } from '../i18n/language.service';

/** Koliko piksela prst mora da pređe da bi se povlačenje računalo kao pomeranje lista. */
const PRAG_POVLACENJA = 24;

/**
 * Ručica na vrhu lista na telefonu (karton, ture, „U blizini”): dodir ili povlačenje nagore
 * otvara ceo list, a povlačenje nadole ga spušta na nisku visinu, da se vidi mapa.
 * Na računaru se ne prikazuje (vidi styles.scss).
 */
@Component({
  selector: 'app-sheet-handle',
  template: `
    <button
      type="button"
      class="sheet-handle"
      [attr.aria-expanded]="expanded()"
      [attr.aria-label]="i18n.t(expanded() ? 'collapseSheet' : 'expandSheet')"
      (click)="onClick()"
      (pointerdown)="onDown($event)"
      (pointerup)="onUp($event)"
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

  /** Gde je prst dodirnuo ručicu (y u pikselima). */
  private startY?: number;

  /** Da li je poslednji dodir bio povlačenje, pa klik ne treba da menja stanje još jednom. */
  private dragged = false;

  protected onDown(event: PointerEvent): void {
    this.startY = event.clientY;
    this.dragged = false;
  }

  /** Povlačenje nagore otvara, nadole spušta list. */
  protected onUp(event: PointerEvent): void {
    if (this.startY === undefined) {
      return;
    }
    const delta = event.clientY - this.startY;
    this.startY = undefined;
    if (Math.abs(delta) >= PRAG_POVLACENJA) {
      this.dragged = true;
      this.expanded.set(delta < 0);
    }
  }

  /** Običan dodir menja stanje: nisko ↔ visoko. */
  protected onClick(): void {
    if (this.dragged) {
      this.dragged = false;
      return;
    }
    this.expanded.set(!this.expanded());
  }
}
