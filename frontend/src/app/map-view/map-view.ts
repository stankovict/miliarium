import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  OnDestroy,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import * as L from 'leaflet';
import { forkJoin } from 'rxjs';
import { Category, Poi } from '../models/content';
import { PoiDetail } from '../poi-detail/poi-detail';
import { ContentService } from '../services/content.service';
import { formatLatLng } from './coords';
import { createPoiIcon } from './poi-icon';

/** Centar Sremske Mitrovice (WGS84: geografska širina, dužina). */
const CENTAR_GRADA: L.LatLngTuple = [44.9764, 19.6123];

/** Zum na kome se vidi ceo centar grada. */
const POCETNI_ZUM = 14;

/** Ispod ovog zuma natpisi pored markera se kriju, da se ne preklapaju. */
const ZUM_ZA_NATPISE = 14;

/** Od ove širine ekrana (px) legenda je podrazumevano otvorena. */
const SIROKI_EKRAN = 720;

/** Izabrano mesto, njegova kategorija i marker na mapi. */
interface Selection {
  poi: Poi;
  category: Category | undefined;
  marker: L.Marker;
}

/** Red legende: kategorija i broj mesta u njoj. */
export interface LegendItem {
  category: Category;
  count: number;
}

/**
 * Prikazuje interaktivnu mapu centriranu na Sremsku Mitrovicu (FZ-01)
 * i mesta kao tesere u boji svoje kategorije (FZ-02), uz legendu kategorija
 * i živo očitavanje koordinata centra prikaza.
 * Klik na marker otvara panel sa detaljima mesta (FZ-03).
 */
@Component({
  imports: [PoiDetail],
  selector: 'app-map-view',
  styleUrl: './map-view.scss',
  templateUrl: './map-view.html',
})
export class MapView implements AfterViewInit, OnDestroy {
  private readonly content = inject(ContentService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  /** Div iz šablona u koji Leaflet crta mapu. */
  private readonly mapContainer = viewChild.required<ElementRef<HTMLDivElement>>('mapContainer');

  /** Panel sa detaljima; postoji samo dok je neko mesto izabrano. */
  private readonly detail = viewChild(PoiDetail);

  /** Leaflet mapa; postoji tek kada se šablon prikaže. */
  private map?: L.Map;

  /** Sloj sa markerima svih mesta. */
  private readonly markerLayer = L.layerGroup();

  /** Centar trenutnog prikaza mape. */
  private readonly center = signal<L.LatLngTuple>(CENTAR_GRADA);

  /** Centar prikaza zapisan u stepenima, minutima i sekundama. */
  protected readonly centerLabel = computed(() => {
    const [lat, lng] = this.center();
    return formatLatLng(lat, lng);
  });

  /** Kategorije koje imaju bar jedno mesto, redom iz `categories.json`. */
  protected readonly legend = signal<LegendItem[]>([]);

  /** Da li je legenda otvorena; na uskim ekranima je podrazumevano zatvorena. */
  protected readonly legendOpen = signal(isWideScreen());

  /** Trenutno izabrano mesto; `undefined` kada je panel zatvoren. */
  protected readonly selected = signal<Selection | undefined>(undefined);

  /** Pravi mapu kada je div iz šablona spreman, pa učitava mesta. */
  ngAfterViewInit(): void {
    this.map = L.map(this.mapContainer().nativeElement, {
      minZoom: 11,
      maxZoom: 19,
      zoomControl: false,
    }).setView(CENTAR_GRADA, POCETNI_ZUM);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> saradnici',
    }).addTo(this.map);

    L.control
      .zoom({ position: 'topright', zoomInTitle: 'Uvećaj', zoomOutTitle: 'Umanji' })
      .addTo(this.map);
    L.control.scale({ position: 'bottomleft', imperial: false, maxWidth: 140 }).addTo(this.map);

    this.markerLayer.addTo(this.map);

    this.map.on('move', () => this.updateCenter());
    this.map.on('zoomend', () => this.updateLabelVisibility());
    // Klik na praznu mapu zatvara panel
    this.map.on('click', () => this.clearSelection(false));
    this.updateCenter();
    this.updateLabelVisibility();

    this.loadMarkers();
  }

  /** Uklanja mapu kada se komponenta uništi, da ne ostane u memoriji. */
  ngOnDestroy(): void {
    this.map?.remove();
  }

  /** Zatvara panel i vraća fokus na marker mesta, da korisnik tastature ne izgubi mesto. */
  protected closeDetail(): void {
    this.clearSelection(true);
  }

  /** Pamti da li je korisnik otvorio ili zatvorio legendu. */
  protected onLegendToggle(event: Event): void {
    this.legendOpen.set((event.target as HTMLDetailsElement).open);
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
        next: ({ categories, pois }) => {
          this.showMarkers(categories, pois);
          this.legend.set(buildLegend(categories, pois));
        },
        error: (err) => console.error('Mesta nisu učitana:', err),
      });
  }

  /** Briše stare markere i crta po jedan za svako mesto, u boji njegove kategorije. */
  private showMarkers(categories: Category[], pois: Poi[]): void {
    const categoryById = new Map(categories.map((c) => [c.id, c]));

    this.markerLayer.clearLayers();
    pois.forEach((poi, index) => {
      const category = categoryById.get(poi.categoryId);
      const marker = L.marker([poi.lat, poi.lng], {
        icon: createPoiIcon(category, { label: poi.name.sr, index }),
        title: poi.name.sr,
        alt: poi.name.sr,
        keyboard: true,
      });
      marker.on('click', () => this.select({ poi, category, marker }));
      marker.addTo(this.markerLayer);
    });
  }

  /** Otvara panel za izabrano mesto, ističe njegov marker i stavlja fokus na naslov panela. */
  private select(selection: Selection): void {
    this.selected()?.marker.getElement()?.classList.remove('is-selected');
    selection.marker.getElement()?.classList.add('is-selected');
    this.selected.set(selection);
    afterNextRender(() => this.detail()?.focusTitle(), { injector: this.injector });
  }

  /** Zatvara panel; ako je `returnFocus` tačno, fokus se vraća na marker izabranog mesta. */
  private clearSelection(returnFocus: boolean): void {
    const current = this.selected();
    if (!current) {
      return;
    }
    const element = current.marker.getElement();
    element?.classList.remove('is-selected');
    this.selected.set(undefined);
    if (returnFocus) {
      element?.focus();
    }
  }

  /** Upisuje trenutni centar mape, za očitavanje koordinata. */
  private updateCenter(): void {
    const c = this.map?.getCenter();
    if (c) {
      this.center.set([c.lat, c.lng]);
    }
  }

  /** Krije natpise pored markera kada je mapa previše odzumirana. */
  private updateLabelVisibility(): void {
    const hidden = (this.map?.getZoom() ?? POCETNI_ZUM) < ZUM_ZA_NATPISE;
    this.mapContainer().nativeElement.classList.toggle('labels-hidden', hidden);
  }
}

/** Pravi redove legende: samo kategorije koje imaju bar jedno mesto. */
export function buildLegend(categories: Category[], pois: Poi[]): LegendItem[] {
  return categories
    .map((category) => ({
      category,
      count: pois.filter((p) => p.categoryId === category.id).length,
    }))
    .filter((item) => item.count > 0);
}

/** Proverava širinu ekrana; u testovima (bez `matchMedia`) smatra da je ekran širok. */
function isWideScreen(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia(`(min-width: ${SIROKI_EKRAN}px)`).matches;
}
