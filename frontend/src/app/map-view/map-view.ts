import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  OnDestroy,
  inject,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import * as L from 'leaflet';
import { forkJoin } from 'rxjs';
import { Category, Poi } from '../models/content';
import { ContentService } from '../services/content.service';
import { createPoiIcon } from './poi-icon';

/** Centar Sremske Mitrovice (WGS84: geografska širina, dužina). */
const CENTAR_GRADA: L.LatLngTuple = [44.9764, 19.6123];

/** Zum na kome se vidi ceo centar grada. */
const POCETNI_ZUM = 14;

/**
 * Prikazuje interaktivnu mapu centriranu na Sremsku Mitrovicu (FZ-01)
 * i mesta kao markere u boji svoje kategorije (FZ-02).
 * Korisnik može da zumira i pomera mapu; podloge dolaze sa OpenStreetMap servera.
 */
@Component({
  imports: [],
  selector: 'app-map-view',
  styleUrl: './map-view.scss',
  templateUrl: './map-view.html',
})
export class MapView implements AfterViewInit, OnDestroy {
  private readonly content = inject(ContentService);
  private readonly destroyRef = inject(DestroyRef);

  /** Div iz šablona u koji Leaflet crta mapu. */
  private readonly mapContainer = viewChild.required<ElementRef<HTMLDivElement>>('mapContainer');

  /** Leaflet mapa; postoji tek kada se šablon prikaže. */
  private map?: L.Map;

  /** Sloj sa markerima svih mesta. */
  private readonly markerLayer = L.layerGroup();

  /** Pravi mapu kada je div iz šablona spreman, pa učitava mesta. */
  ngAfterViewInit(): void {
    this.map = L.map(this.mapContainer().nativeElement, {
      minZoom: 11,
      maxZoom: 19,
    }).setView(CENTAR_GRADA, POCETNI_ZUM);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> saradnici',
    }).addTo(this.map);

    this.markerLayer.addTo(this.map);
    this.loadMarkers();
  }

  /** Uklanja mapu kada se komponenta uništi, da ne ostane u memoriji. */
  ngOnDestroy(): void {
    this.map?.remove();
  }

  /**
   * Učitava kategorije i mesta, pa za svako mesto dodaje marker.
   * Greška pri učitavanju se ispisuje u konzolu; mapa i dalje radi, samo bez markera.
   */
  private loadMarkers(): void {
    forkJoin({
      categories: this.content.getCategories(),
      pois: this.content.getPois(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ categories, pois }) => this.showMarkers(categories, pois),
        error: (err) => console.error('Mesta nisu učitana:', err),
      });
  }

  /** Briše stare markere i crta po jedan za svako mesto, u boji njegove kategorije. */
  private showMarkers(categories: Category[], pois: Poi[]): void {
    const categoryById = new Map(categories.map((c) => [c.id, c]));

    this.markerLayer.clearLayers();
    for (const poi of pois) {
      L.marker([poi.lat, poi.lng], {
        icon: createPoiIcon(categoryById.get(poi.categoryId)),
        title: poi.name.sr,
        alt: poi.name.sr,
        keyboard: true,
      }).addTo(this.markerLayer);
    }
  }
}
