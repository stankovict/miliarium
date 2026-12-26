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
import { MapKey } from '../map-key/map-key';
import { MaterialDefs } from '../material-defs/material-defs';
import { Masthead } from '../masthead/masthead';
import { Category, Poi } from '../models/content';
import { PoiDetail } from '../poi-detail/poi-detail';
import { ContentService } from '../services/content.service';
import { formatLatLng } from './coords';
import { HISTORICAL_LABELS, createHistoricalLabel } from './historical-labels';
import { createPoiIcon } from './poi-icon';
import { Box, pickVisibleLabels } from './label-layout';
import {
  ROK_ZA_LOKACIJU,
  createAccuracyCircle,
  createLocateControl,
  createUserMarker,
  locationErrorMessage,
  setLocateActive,
} from './user-location';

/** Centar Sremske Mitrovice (WGS84: geografska širina, dužina). */
const CENTAR_GRADA: L.LatLngTuple = [44.9764, 19.6123];

/** Zum na kome se vidi ceo centar grada. */
const POCETNI_ZUM = 14;

/** Najmanji zum na koji mapa prelazi kada se mesto izabere iz pretrage. */
const ZUM_ZA_MESTO = 16;

/** Ispod ovog zuma svi natpisi pored markera se kriju, da mapa ne bude pretrpana. */
const ZUM_ZA_NATPISE = 14;

/** Posle koliko milisekundi poruka o lokaciji sama nestaje. */
const TRAJANJE_PORUKE = 8000;

/** Od ove širine ekrana (px) ključ karte je podrazumevano otvoren. */
const SIROKI_EKRAN = 720;

/** Izabrano mesto, njegova kategorija i marker na mapi. */
interface Selection {
  poi: Poi;
  category: Category | undefined;
  marker: L.Marker;
}

/** Deo visine ekrana koji na telefonu pokriva karton (isto kao 68dvh u stilu kartona). */
const VISINA_KARTONA = 0.68;

/** Red ključa karte: kategorija i broj mesta u njoj. */
export interface LegendItem {
  category: Category;
  count: number;
}

/**
 * Prikazuje interaktivnu mapu centriranu na Sremsku Mitrovicu (FZ-01)
 * i mesta kao novčiće u boji svoje kategorije (FZ-02), uz ključ karte
 * i živo očitavanje koordinata centra prikaza.
 * Klik na marker otvara panel sa detaljima mesta (FZ-03).
 * Klik na kategoriju u ključu karte sakriva ili prikazuje njena mesta (FZ-04).
 * Pretraga u zaglavlju pronalazi mesto po nazivu i otvara ga (FZ-05).
 * Dugme „Moja lokacija" prikazuje gde je korisnik, uz njegovu dozvolu (FZ-06).
 */
@Component({
  imports: [MapKey, Masthead, MaterialDefs, PoiDetail],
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

  /** Markeri redom iz `pois.json`; redosled je i prioritet natpisa. */
  private markers: L.Marker[] = [];

  /** Kategorija svakog markera, za filter. */
  private readonly markerCategory = new Map<L.Marker, string>();

  /** Marker i kategorija za svako mesto, po oznaci mesta (za pretragu). */
  private readonly entryByPoiId = new Map<string, Omit<Selection, 'poi'>>();

  /** Sva učitana mesta, za pretragu. */
  protected readonly pois = signal<readonly Poi[]>([]);

  /** Centar trenutnog prikaza mape. */
  private readonly center = signal<L.LatLngTuple>(CENTAR_GRADA);

  /** Centar prikaza zapisan u stepenima, minutima i sekundama. */
  protected readonly centerLabel = computed(() => {
    const [lat, lng] = this.center();
    return formatLatLng(lat, lng);
  });

  /** Kategorije koje imaju bar jedno mesto, redom iz `categories.json`. */
  protected readonly legend = signal<LegendItem[]>([]);

  /** Da li je ključ karte otvoren; na uskim ekranima je podrazumevano zatvoren. */
  protected readonly legendOpen = signal(isWideScreen());

  /** Oznake kategorija koje je korisnik isključio u ključu karte (FZ-04). */
  protected readonly hiddenCategories = signal<ReadonlySet<string>>(new Set());

  /** Trenutno izabrano mesto; `undefined` kada je panel zatvoren. */
  protected readonly selected = signal<Selection | undefined>(undefined);

  /** Poruka kada lokacija nije dostupna (NFZ-06); `undefined` kada nema poruke. */
  protected readonly locationMessage = signal<string | undefined>(undefined);

  /** Dugme „Moja lokacija" na mapi. */
  private locateControl?: ReturnType<typeof createLocateControl>;

  /** Broj praćenja lokacije iz `watchPosition`; `undefined` kada je praćenje isključeno. */
  private watchId?: number;

  /** Tačka „ovde si" i krug preciznosti; postoje dok je praćenje uključeno. */
  private userMarker?: L.Marker;
  private accuracyCircle?: L.Circle;

  /** Tajmer koji sklanja poruku o lokaciji. */
  private messageTimer?: ReturnType<typeof setTimeout>;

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
    this.locateControl = createLocateControl(() => this.toggleLocation());
    this.locateControl.addTo(this.map);
    L.control.scale({ position: 'bottomleft', imperial: false, maxWidth: 140 }).addTo(this.map);

    this.drawHistoricalLabels();
    this.markerLayer.addTo(this.map);

    this.map.on('move', () => this.updateCenter());
    // Natpisi se raspoređuju kada se mapa zaustavi (posle zuma ili pomeranja)
    this.map.on('moveend', () => this.updateLabels());
    // Klik na praznu mapu zatvara panel
    this.map.on('click', () => this.clearSelection(false));
    this.updateCenter();

    this.loadMarkers();
  }

  /** Uklanja mapu kada se komponenta uništi, da ne ostane u memoriji. */
  ngOnDestroy(): void {
    this.stopLocation();
    clearTimeout(this.messageTimer);
    this.map?.remove();
  }

  /**
   * Uključuje ili isključuje prikaz lokacije korisnika (FZ-06).
   * Pregledač pita za dozvolu tek na prvi klik, nikad sam od sebe.
   * Lokacija se ne šalje nigde i ne čuva se: koristi se samo za tačku na mapi.
   */
  protected toggleLocation(): void {
    if (this.watchId !== undefined) {
      this.stopLocation();
      return;
    }
    const geolocation = typeof navigator === 'undefined' ? undefined : navigator.geolocation;
    if (!geolocation) {
      this.showLocationMessage(locationErrorMessage(undefined));
      return;
    }

    this.locationMessage.set(undefined);
    setLocateActive(this.locateControl?.button, true);
    let firstFix = true;
    this.watchId = geolocation.watchPosition(
      (position) => {
        this.showUserPosition(position, firstFix);
        firstFix = false;
      },
      (error) => {
        this.stopLocation();
        this.showLocationMessage(locationErrorMessage(error.code));
      },
      { enableHighAccuracy: true, timeout: ROK_ZA_LOKACIJU, maximumAge: 10000 },
    );
  }

  /** Zatvara poruku o lokaciji. */
  protected dismissLocationMessage(): void {
    clearTimeout(this.messageTimer);
    this.locationMessage.set(undefined);
  }

  /**
   * Crta ili pomera tačku „ovde si" i krug preciznosti.
   * Na prvo očitavanje mapa se pomera do korisnika; posle toga ne, da ne ometa razgledanje.
   */
  private showUserPosition(position: GeolocationPosition, centerOnUser: boolean): void {
    if (!this.map) {
      return;
    }
    const latlng: L.LatLngTuple = [position.coords.latitude, position.coords.longitude];
    if (this.userMarker && this.accuracyCircle) {
      this.userMarker.setLatLng(latlng);
      this.accuracyCircle.setLatLng(latlng).setRadius(position.coords.accuracy);
    } else {
      this.accuracyCircle = createAccuracyCircle(latlng, position.coords.accuracy).addTo(this.map);
      this.userMarker = createUserMarker(latlng).addTo(this.map);
    }
    if (centerOnUser) {
      this.map.setView(latlng, Math.max(this.map.getZoom(), ZUM_ZA_MESTO));
    }
  }

  /** Prekida praćenje lokacije i sklanja tačku sa mape. */
  private stopLocation(): void {
    if (this.watchId !== undefined) {
      navigator.geolocation?.clearWatch(this.watchId);
      this.watchId = undefined;
    }
    this.userMarker?.remove();
    this.accuracyCircle?.remove();
    this.userMarker = undefined;
    this.accuracyCircle = undefined;
    setLocateActive(this.locateControl?.button, false);
  }

  /** Prikazuje poruku o lokaciji, koja sama nestaje posle nekoliko sekundi. */
  private showLocationMessage(message: string): void {
    clearTimeout(this.messageTimer);
    this.locationMessage.set(message);
    this.messageTimer = setTimeout(() => this.locationMessage.set(undefined), TRAJANJE_PORUKE);
  }

  /**
   * Na telefonu karton pokriva donji deo ekrana, pa mapu pomera tako da izabrano mesto
   * bude u vidljivom delu iznad kartona. Na širokom ekranu ne radi ništa.
   */
  private keepVisibleAboveSheet(poi: Poi): void {
    if (!this.map || !isNarrowScreen()) {
      return;
    }
    const height = this.map.getSize().y;
    const visibleCenterY = (height * (1 - VISINA_KARTONA)) / 2;
    const point = this.map.latLngToContainerPoint([poi.lat, poi.lng]);
    this.map.panBy([0, point.y - visibleCenterY]);
  }

  /** Zatvara panel i vraća fokus na marker mesta, da korisnik tastature ne izgubi mesto. */
  protected closeDetail(): void {
    this.clearSelection(true);
  }

  /** Uključuje ili isključuje prikaz mesta jedne kategorije (FZ-04). */
  protected toggleCategory(categoryId: string): void {
    const hidden = new Set(this.hiddenCategories());
    if (hidden.has(categoryId)) {
      hidden.delete(categoryId);
    } else {
      hidden.add(categoryId);
    }
    this.hiddenCategories.set(hidden);
    this.applyFilter();
  }

  /**
   * Prikazuje mesto izabrano u pretrazi: uključuje njegovu kategoriju ako je bila isključena,
   * pomera mapu do njega i otvara njegov panel (FZ-05).
   */
  protected goToPoi(poi: Poi): void {
    const entry = this.entryByPoiId.get(poi.id);
    if (!entry || !this.map) {
      return;
    }

    if (this.hiddenCategories().has(poi.categoryId)) {
      const hidden = new Set(this.hiddenCategories());
      hidden.delete(poi.categoryId);
      this.hiddenCategories.set(hidden);
      this.applyFilter();
    }

    this.map.setView([poi.lat, poi.lng], Math.max(this.map.getZoom(), ZUM_ZA_MESTO));
    this.select({ poi, ...entry });
  }

  /** Ponovo prikazuje mesta svih kategorija. */
  protected showAllCategories(): void {
    this.hiddenCategories.set(new Set());
    this.applyFilter();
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
          this.pois.set(pois);
          this.showMarkers(categories, pois);
          this.legend.set(buildLegend(categories, pois));
          this.updateLabels();
          // Posle uvodne animacije natpisi se pri zumu pojavljuju odmah, bez kašnjenja
          setTimeout(() => this.mapContainer().nativeElement.classList.add('labels-settled'), 2000);
        },
        error: (err) => console.error('Mesta nisu učitana:', err),
      });
  }

  /** Briše stare markere i crta po jedan za svako mesto, u boji njegove kategorije. */
  private showMarkers(categories: Category[], pois: Poi[]): void {
    const categoryById = new Map(categories.map((c) => [c.id, c]));

    this.markerLayer.clearLayers();
    this.markers = [];
    this.markerCategory.clear();
    this.entryByPoiId.clear();
    pois.forEach((poi, index) => {
      const category = categoryById.get(poi.categoryId);
      const marker = L.marker([poi.lat, poi.lng], {
        icon: createPoiIcon(category, { label: poi.name.sr, index }),
        title: poi.name.sr,
        alt: poi.name.sr,
        keyboard: true,
      });
      marker.on('click', () => this.select({ poi, category, marker }));
      this.markers.push(marker);
      this.markerCategory.set(marker, poi.categoryId);
      this.entryByPoiId.set(poi.id, { marker, category });
    });
    this.applyFilter();
  }

  /**
   * Na mapi ostavlja samo markere kategorija koje nisu isključene.
   * Ako je izabrano mesto sakriveno, zatvara se i njegov panel.
   */
  private applyFilter(): void {
    const hidden = this.hiddenCategories();
    for (const marker of this.markers) {
      const visible = !hidden.has(this.markerCategory.get(marker) ?? '');
      if (visible && !this.markerLayer.hasLayer(marker)) {
        this.markerLayer.addLayer(marker);
      } else if (!visible && this.markerLayer.hasLayer(marker)) {
        this.markerLayer.removeLayer(marker);
      }
    }

    const current = this.selected();
    if (current && !this.markerLayer.hasLayer(current.marker)) {
      this.clearSelection(false);
    }
    this.updateLabels();
  }

  /** Otvara panel za izabrano mesto, ističe njegov marker i stavlja fokus na naslov panela. */
  private select(selection: Selection): void {
    this.selected()?.marker.getElement()?.classList.remove('is-selected');
    selection.marker.getElement()?.classList.add('is-selected');
    this.mapContainer().nativeElement.classList.add('detail-open');
    this.selected.set(selection);
    this.keepVisibleAboveSheet(selection.poi);
    this.updateLabels();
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
    this.mapContainer().nativeElement.classList.remove('detail-open');
    this.selected.set(undefined);
    this.updateLabels();
    if (returnFocus) {
      element?.focus();
    }
  }

  /**
   * Ispisuje antičke nazive (SAVVS, SIRMIVM) u posebnom sloju između podloga i oznaka,
   * da se odmah vidi šta je istorija, a šta današnji grad. Natpisi ne primaju klikove.
   */
  private drawHistoricalLabels(): void {
    if (!this.map) {
      return;
    }
    const pane = this.map.createPane('historical');
    pane.style.zIndex = '450';
    pane.style.pointerEvents = 'none';
    for (const label of HISTORICAL_LABELS) {
      createHistoricalLabel(label).addTo(this.map);
    }
  }

  /** Upisuje trenutni centar mape, za očitavanje koordinata. */
  private updateCenter(): void {
    const c = this.map?.getCenter();
    if (c) {
      this.center.set([c.lat, c.lng]);
    }
  }

  /**
   * Raspoređuje natpise pored markera:
   * ispod zuma 14 krije sve, a iznad prikazuje one koji se ne preklapaju
   * sa drugim natpisima i tuđim teserama. Prednost ima izabrano mesto,
   * pa ostala redom iz `pois.json`.
   */
  private updateLabels(): void {
    const container = this.mapContainer().nativeElement;
    const zoomedOut = (this.map?.getZoom() ?? POCETNI_ZUM) < ZUM_ZA_NATPISE;
    container.classList.toggle('labels-hidden', zoomedOut);
    if (zoomedOut) {
      return;
    }

    const selectedMarker = this.selected()?.marker;
    const ordered = selectedMarker
      ? [selectedMarker, ...this.markers.filter((m) => m !== selectedMarker)]
      : this.markers;

    const elements = ordered
      .map((m) => m.getElement())
      // Sakriveni markeri (filter) nemaju element na mapi
      .filter((el): el is HTMLElement => Boolean(el));

    // Prvo vrati sve natpise, da bi mogli da se izmere
    elements.forEach((el) => el.classList.remove('label-collides'));

    const items = elements.map((el) => ({
      label: measure(el.querySelector('.poi-label')),
      // Novčić je krug: uglovi njegovog pravougaonika su prazni, pa ga malo smanjimo
      marker: measure(el.querySelector('.coin'), 5),
    }));
    const visible = pickVisibleLabels(items, selectedMarker !== undefined);

    elements.forEach((el, i) => el.classList.toggle('label-collides', !visible[i]));
  }
}

/** Pravi redove ključa karte: samo kategorije koje imaju bar jedno mesto. */
export function buildLegend(categories: Category[], pois: Poi[]): LegendItem[] {
  return categories
    .map((category) => ({
      category,
      count: pois.filter((p) => p.categoryId === category.id).length,
    }))
    .filter((item) => item.count > 0);
}

/**
 * Meri element na ekranu, umanjen za `inset` piksela sa svake strane.
 * Ako element ne postoji, vraća prazan pravougaonik.
 */
function measure(el: Element | null, inset = 0): Box {
  const r = el?.getBoundingClientRect();
  return r
    ? { left: r.left + inset, top: r.top + inset, right: r.right - inset, bottom: r.bottom - inset }
    : { left: 0, top: 0, right: 0, bottom: 0 };
}

/** Da li je ekran uzak (telefon); u testovima (bez `matchMedia`) smatra da nije. */
function isNarrowScreen(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return !window.matchMedia(`(min-width: ${SIROKI_EKRAN}px)`).matches;
}

/** Proverava širinu ekrana; u testovima (bez `matchMedia`) smatra da je ekran širok. */
function isWideScreen(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia(`(min-width: ${SIROKI_EKRAN}px)`).matches;
}
