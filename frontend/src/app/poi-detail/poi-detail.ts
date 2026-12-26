import { Component, ElementRef, computed, input, output, viewChild } from '@angular/core';
import { formatLatLng } from '../map-view/coords';
import { Category, Poi } from '../models/content';

/**
 * Panel sa detaljima izabranog mesta (FZ-03), oblikovan kao stranica muzejskog kataloga.
 * Prikazuje naziv, kategoriju, opis, fotografiju, adresu, radno vreme i cenu ulaznice;
 * polja koja mesto nema se ne prikazuju.
 */
@Component({
  imports: [],
  selector: 'app-poi-detail',
  styleUrl: './poi-detail.scss',
  templateUrl: './poi-detail.html',
  host: {
    role: 'dialog',
    'aria-modal': 'false',
    '[attr.aria-labelledby]': '"poi-detail-title"',
    '(keydown.escape)': 'closed.emit()',
  },
})
export class PoiDetail {
  /** Izabrano mesto. */
  readonly poi = input.required<Poi>();

  /** Kategorija mesta; ako ne postoji u `categories.json`, panel radi i bez nje. */
  readonly category = input<Category | undefined>();

  /** Javlja da korisnik želi da zatvori panel (dugme „Zatvori” ili taster Esc). */
  readonly closed = output<void>();

  /** Naslov panela; dobija fokus kada se panel otvori, da čitač ekrana pročita naziv mesta. */
  private readonly title = viewChild.required<ElementRef<HTMLHeadingElement>>('title');

  /** Koordinate mesta u stepenima, minutima i sekundama. */
  protected readonly coords = computed(() => formatLatLng(this.poi().lat, this.poi().lng));

  /** Prva fotografija mesta, ako postoji. */
  protected readonly image = computed(() => this.poi().images?.[0]);

  /** Da li mesto ima bar jedan praktičan podatak (adresa, radno vreme, ulaznica). */
  protected readonly hasFacts = computed(() => {
    const p = this.poi();
    return Boolean(p.address || p.openingHours || p.ticket);
  });

  /** Stavlja fokus na naslov; mapa ga poziva svaki put kada korisnik izabere mesto. */
  focusTitle(): void {
    this.title().nativeElement.focus();
  }
}
