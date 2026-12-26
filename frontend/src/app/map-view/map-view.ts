import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  OnDestroy,
  afterNextRender,
  computed,
  effect,
  inject,
  isDevMode,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Location } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import * as L from 'leaflet';
import { catchError, forkJoin, of } from 'rxjs';
import { FavoritesService } from '../favorites/favorites.service';
import { laurelBadgeSvg } from '../favorites/laurel';
import { LanguageService } from '../i18n/language.service';
import { MessageKey } from '../i18n/messages';
import { MapKey } from '../map-key/map-key';
import { MaterialDefs } from '../material-defs/material-defs';
import { LatLng } from '../nearby-panel/nearby';
import { NearbyPanel } from '../nearby-panel/nearby-panel';
import { Masthead } from '../masthead/masthead';
import { Category, Emperor, Poi, Tour } from '../models/content';
import { distanceMeters } from '../nearby-panel/nearby';
import { coinSvg, imprintSvg } from '../treasury/coin-art';
import { RomanCoin } from '../treasury/roman-coin';
import { TreasuryService } from '../treasury/treasury.service';
import { PoiDetail } from '../poi-detail/poi-detail';
import { PUTANJA_MESTA, poiIdFromPath } from '../poi-detail/share-link';
import { ContentService } from '../services/content.service';
import { TourPanel } from '../tour-panel/tour-panel';
import { formatLatLng } from './coords';
import { HISTORICAL_LABELS, createHistoricalLabel } from './historical-labels';
import { createPoiIcon } from './poi-icon';
import { createRouteLayer, routePoints, setStopBadge } from './tour-route';
import { Box, pickVisibleLabels } from './label-layout';
import {
  ROK_ZA_LOKACIJU,
  createAccuracyCircle,
  createLocateControl,
  createUserMarker,
  locationErrorMessage,
  setLocateActive,
  setLocateLabels,
} from './user-location';

/** Centar Sremske Mitrovice (WGS84: geografska širina, dužina). */
const CENTAR_GRADA: L.LatLngTuple = [44.9764, 19.6123];

/** Zum na kome se vidi ceo centar grada. */
const POCETNI_ZUM = 14;

/** Najmanji zum na koji mapa prelazi kada se mesto izabere iz pretrage. */
const ZUM_ZA_MESTO = 16;

/** Ispod ovog zuma svi natpisi pored markera se kriju, da mapa ne bude pretrpana. */
const ZUM_ZA_NATPISE = 14;

/** Na koliko metara od stanice se osvaja njen novčić (FZ-18). */
const RAZDALJINA_ZA_NOVCIC = 50;

/** Šta piše u poruci „Iskovan novčić!”. */
interface CoinToast {
  emperor: Emperor;
  place: string;
  center: string;
  seed: string;
  count: number;
  total: number;
  complete: boolean;
}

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

/** Deo visine ekrana koji na telefonu pokriva nizak list (isto kao 42dvh u stilovima listova). */
const VISINA_LISTA_TURE = 0.42;

/** Deo visine ekrana koji na telefonu pokriva nizak karton (isto kao 42dvh u stilu kartona). */
const VISINA_KARTONA = 0.42;

/** Približna donja ivica sklopljene kartuše na telefonu (px), dok je otvoren list. */
const VISINA_SKLOPLJENE_KARTUSE = 130;

/** Približna visina uske trake obilaska na telefonu (px), sa razmakom. */
const VISINA_TRAKE = 120;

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
 * Dugme „Ture" otvara listu tura (FZ-07); izabrana tura se crta kao linija sa
 * numerisanim stanicama, a ostala mesta izblede (FZ-08).
 * U obilasku ture mapa prati trenutnu stanicu (FZ-09).
 * Svi natpisi, i oni koje crta Leaflet, prate izabrani jezik (FZ-10).
 * Dugme „U blizini” otvara mesta poređana po udaljenosti od korisnika (FZ-13).
 * Adresa u pregledaču prati otvoreno mesto (`/mesto/<oznaka>`), a takav link otvara mesto (FZ-15).
 * Na 50 m od stanice ture sa carem osvaja se njegov novčić za riznicu (FZ-18, FZ-19).
 */
@Component({
  imports: [MapKey, Masthead, MaterialDefs, NearbyPanel, PoiDetail, RomanCoin, TourPanel],
  selector: 'app-map-view',
  styleUrl: './map-view.scss',
  templateUrl: './map-view.html',
})
export class MapView implements AfterViewInit, OnDestroy {
  private readonly content = inject(ContentService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  /** Riznica: osvojeni novčići careva (FZ-18, FZ-19). */
  private readonly treasury = inject(TreasuryService);
  /** Omiljena mesta: njihovi novčići dobijaju zlatan venac (FZ-14). */
  protected readonly favorites = inject(FavoritesService);
  /** Adresa u pregledaču: prati izabrano mesto, da se link može podeliti (FZ-15). */
  private readonly location = inject(Location);
  /** Jezik interfejsa (FZ-10). */
  protected readonly i18n = inject(LanguageService);

  /** Div iz šablona u koji Leaflet crta mapu. */
  private readonly mapContainer = viewChild.required<ElementRef<HTMLDivElement>>('mapContainer');

  /** Panel sa detaljima; postoji samo dok je neko mesto izabrano. */
  private readonly detail = viewChild(PoiDetail);

  /** List sa turama; postoji samo dok je otvoren. */
  private readonly tourPanel = viewChild(TourPanel);

  /** List „U blizini”; postoji samo dok je otvoren. */
  private readonly nearbyPanel = viewChild(NearbyPanel);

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
    return formatLatLng(lat, lng, this.i18n.lang());
  });

  /** Kategorije koje imaju bar jedno mesto, redom iz `categories.json`. */
  protected readonly legend = signal<LegendItem[]>([]);

  /** Da li je ključ karte otvoren; na uskim ekranima je podrazumevano zatvoren. */
  protected readonly legendOpen = signal(isWideScreen());

  /** Oznake kategorija koje je korisnik isključio u ključu karte (FZ-04). */
  protected readonly hiddenCategories = signal<ReadonlySet<string>>(new Set());

  /** Trenutno izabrano mesto; `undefined` kada je panel zatvoren. */
  protected readonly selected = signal<Selection | undefined>(undefined);

  /** Sve kategorije, za list „U blizini”. */
  protected readonly categories = signal<readonly Category[]>([]);

  /** Da li je list „U blizini” otvoren (FZ-13). */
  protected readonly nearbyOpen = signal(false);

  /** Lokacija korisnika za list „U blizini”; `undefined` dok se traži ili ako nije dostupna. */
  protected readonly nearbyOrigin = signal<LatLng | undefined>(undefined);

  /** Da li se lokacija za list „U blizini” još traži. */
  protected readonly nearbyLocating = signal(false);

  /** Zašto lokacija za list „U blizini” nije dostupna. */
  protected readonly nearbyError = signal<MessageKey | undefined>(undefined);

  /** Carevi čiji se novčići skupljaju na turama (FZ-18). */
  protected readonly emperors = signal<readonly Emperor[]>([]);

  /** Poruka „Iskovan novčić!”; `undefined` kada je nema. */
  protected readonly coinToast = signal<CoinToast | undefined>(undefined);

  /** Tajmer koji sklanja poruku o novčiću. */
  private coinToastTimer?: ReturnType<typeof setTimeout>;

  /** Sve ture iz `tours.json`. */
  protected readonly tours = signal<readonly Tour[]>([]);

  /** Da li je list sa turama otvoren. */
  protected readonly toursOpen = signal(false);

  /** Tura prikazana na mapi; `undefined` kada nijedna nije izabrana. */
  protected readonly activeTour = signal<Tour | undefined>(undefined);

  /**
   * Natpis dugmeta na kartonu: dok je list sa turama otvoren, karton se zatvara povratkom
   * na turu (ili listu tura), pa to i piše na dugmetu.
   */
  protected readonly detailCloseLabel = computed(() => {
    if (this.nearbyOpen()) {
      return this.i18n.t('backToList');
    }
    if (!this.toursOpen()) {
      return this.i18n.t('close');
    }
    return this.i18n.t(this.activeTour() ? 'backToTour' : 'backToTours');
  });

  /** Redni broj (od 0) trenutne stanice u obilasku; `undefined` van obilaska. */
  protected readonly tourStop = signal<number | undefined>(undefined);

  /** Da li je ekran uzak (telefon); prati promenu veličine prozora. */
  protected readonly narrow = signal(isNarrowScreen());

  /** Da li je otvoren neki list: karton, ture ili „U blizini”. */
  protected readonly panelOpen = computed(
    () => this.selected() !== undefined || this.toursOpen() || this.nearbyOpen(),
  );

  /** Da li je tura na telefonu smanjena na usku traku (posle „×” na kartonu). */
  protected readonly tourMinimized = signal(false);

  /** Da li karton ima i „×”: kad je otvoren iz ture ili liste „U blizini”. */
  protected readonly detailDismissible = computed(() => this.toursOpen() || this.nearbyOpen());

  /** Prati prelazak između telefona i šireg ekrana. */
  private readonly narrowQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(`(max-width: ${SIROKI_EKRAN - 1}px)`)
      : undefined;
  private readonly onNarrowChange = (event: MediaQueryListEvent) => this.narrow.set(event.matches);

  /** Linija izabrane ture na mapi. */
  private routeLayer?: L.LayerGroup;

  /** Poruka kada lokacija nije dostupna (NFZ-06); `undefined` kada nema poruke. */
  protected readonly locationMessage = signal<MessageKey | undefined>(undefined);

  /** Atribucija podloge koja je trenutno na mapi (menja se sa jezikom). */
  private attribution = osmAttribution('saradnici');

  /** Dugme „Moja lokacija" na mapi. */
  private locateControl?: ReturnType<typeof createLocateControl>;

  /** Broj praćenja lokacije iz `watchPosition`; `undefined` kada je praćenje isključeno. */
  private watchId?: number;

  /** Tačka „ovde si" i krug preciznosti; postoje dok je praćenje uključeno. */
  private userMarker?: L.Marker;
  private accuracyCircle?: L.Circle;

  /** Tajmer koji sklanja poruku o lokaciji. */
  private messageTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    // Dok je otvoren karton ili list sa turama, kontrole na desnoj strani se pomeraju levo od njega
    effect(() => {
      const panelOpen = this.selected() !== undefined || this.toursOpen() || this.nearbyOpen();
      this.mapContainer().nativeElement.classList.toggle('detail-open', panelOpen);
    });
    this.narrowQuery?.addEventListener('change', this.onNarrowChange);
    // Kada se osvoji novčić, značke stanica izabrane ture se osvežavaju (otisak postaje novčić)
    effect(() => {
      this.treasury.earned();
      untracked(() => this.markTourStops());
    });
    // Kada se promeni spisak omiljenih, novčići sačuvanih mesta dobijaju ili gube venac
    effect(() => {
      this.favorites.ids();
      untracked(() => this.markFavorites());
    });
    // Kada se promeni jezik, prevode se i natpisi koje je nacrtao Leaflet
    effect(() => {
      this.i18n.lang();
      untracked(() => this.applyLanguage());
    });
  }

  /**
   * Prevodi natpise koje Angular ne vidi, jer ih crta Leaflet:
   * dugmad za zum i lokaciju, atribuciju podloge i nazive pored novčića.
   */
  private applyLanguage(): void {
    if (!this.map) {
      return;
    }
    const container = this.mapContainer().nativeElement;
    for (const [selector, key] of [
      ['.leaflet-control-zoom-in', 'zoomIn'],
      ['.leaflet-control-zoom-out', 'zoomOut'],
    ] as const) {
      const button = container.querySelector(selector);
      button?.setAttribute('title', this.i18n.t(key));
      button?.setAttribute('aria-label', this.i18n.t(key));
    }
    setLocateLabels(
      this.locateControl?.button,
      this.i18n.t('locateTitle'),
      this.i18n.t('locateLabel'),
    );

    const attribution = osmAttribution(this.i18n.t('attribution'));
    if (attribution !== this.attribution) {
      this.map.attributionControl.removeAttribution(this.attribution).addAttribution(attribution);
      this.attribution = attribution;
    }

    // Natpis pored novčića: nova ikonica za buduće crtanje i odmah novi tekst na mapi
    const byId = new Map(this.pois().map((p) => [p.id, p]));
    for (const [poiId, entry] of this.entryByPoiId) {
      const poi = byId.get(poiId);
      if (!poi) {
        continue;
      }
      const name = this.i18n.text(poi.name);
      const index = this.markers.indexOf(entry.marker);
      entry.marker.options.icon = createPoiIcon(entry.category, { label: name, index });
      entry.marker.options.title = name;
      const element = entry.marker.getElement();
      const label = element?.querySelector('.poi-label');
      if (label) {
        label.textContent = name;
      }
      element?.setAttribute('title', name);
    }
    this.updateLabels();
  }

  /** Pravi mapu kada je div iz šablona spreman, pa učitava mesta. */
  ngAfterViewInit(): void {
    this.map = L.map(this.mapContainer().nativeElement, {
      minZoom: 11,
      maxZoom: 19,
      zoomControl: false,
    }).setView(CENTAR_GRADA, POCETNI_ZUM);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      // CORS zahtev, da service worker može da sačuva već viđene delove mape za rad bez interneta (FZ-12)
      crossOrigin: true,
      attribution: this.attribution,
    }).addTo(this.map);

    L.control.zoom({ position: 'topright' }).addTo(this.map);
    this.locateControl = createLocateControl(() => this.toggleLocation());
    this.locateControl.addTo(this.map);
    this.applyLanguage();
    L.control.scale({ position: 'bottomleft', imperial: false, maxWidth: 140 }).addTo(this.map);

    this.drawHistoricalLabels();
    this.markerLayer.addTo(this.map);

    this.map.on('move', () => this.updateCenter());
    // Natpisi se raspoređuju kada se mapa zaustavi (posle zuma ili pomeranja)
    this.map.on('moveend', () => this.updateLabels());
    // Dodir na praznu mapu sklanja ono što je preko nje
    this.map.on('click', () => this.onMapTap());
    this.updateCenter();

    this.loadMarkers();
  }

  /** Uklanja mapu kada se komponenta uništi, da ne ostane u memoriji. */
  ngOnDestroy(): void {
    this.narrowQuery?.removeEventListener('change', this.onNarrowChange);
    this.stopLocation();
    clearTimeout(this.messageTimer);
    clearTimeout(this.coinToastTimer);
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

  /** Otvara ili zatvara list sa turama (FZ-07); zatvaranje sklanja i turu sa mape. */
  protected toggleTours(): void {
    if (this.toursOpen()) {
      this.closeTours();
      return;
    }
    this.clearSelection(false);
    this.nearbyOpen.set(false);
    this.tourMinimized.set(false);
    this.toursOpen.set(true);
    this.focusTourPanel();
  }

  /**
   * „×” na kartonu: zatvara karton i ostavlja mapu. Ako je izabrana tura, ostaje na mapi
   * kao uska traka (FZ-08/09); inače se zatvara i list sa koga je karton otvoren.
   */
  protected dismissDetail(): void {
    this.clearSelection(false);
    if (this.toursOpen() && this.activeTour()) {
      this.tourMinimized.set(true);
      return;
    }
    this.closeTours();
    this.nearbyOpen.set(false);
  }

  /**
   * Otvara ili zatvara list „U blizini” (FZ-13, SK-03): traži lokaciju jednom
   * i prikazuje mesta od najbližeg. Ako lokacija nije dostupna, list prikazuje poruku
   * i mesta po nazivu. Ako je praćenje lokacije već uključeno, koristi tu tačku odmah.
   */
  protected toggleNearby(): void {
    if (this.nearbyOpen()) {
      this.nearbyOpen.set(false);
      return;
    }
    this.clearSelection(false);
    this.closeTours();
    this.nearbyOpen.set(true);
    this.nearbyError.set(undefined);
    this.focusNearbyPanel();

    const known = this.userMarker?.getLatLng();
    if (known) {
      this.nearbyOrigin.set({ lat: known.lat, lng: known.lng });
      this.nearbyLocating.set(false);
      return;
    }
    this.nearbyOrigin.set(undefined);
    const geolocation = typeof navigator === 'undefined' ? undefined : navigator.geolocation;
    if (!geolocation) {
      this.nearbyError.set(locationErrorMessage(undefined));
      return;
    }
    this.nearbyLocating.set(true);
    geolocation.getCurrentPosition(
      (position) => {
        this.nearbyLocating.set(false);
        this.nearbyOrigin.set({ lat: position.coords.latitude, lng: position.coords.longitude });
        this.collectCoinsNear(position.coords.latitude, position.coords.longitude);
      },
      (error) => {
        this.nearbyLocating.set(false);
        this.nearbyError.set(locationErrorMessage(error.code));
      },
      { enableHighAccuracy: true, timeout: ROK_ZA_LOKACIJU, maximumAge: 60000 },
    );
  }

  /** Zatvara list „U blizini”. */
  protected closeNearby(): void {
    this.nearbyOpen.set(false);
  }

  /** Posle prikaza stavlja fokus na naslov lista „U blizini”. */
  private focusNearbyPanel(): void {
    afterNextRender(() => this.nearbyPanel()?.focusTitle(), { injector: this.injector });
  }

  /** Zatvara list sa turama i sklanja izabranu turu sa mape. */
  protected closeTours(): void {
    this.clearTour();
    this.tourMinimized.set(false);
    this.toursOpen.set(false);
  }

  /**
   * Prikazuje turu na mapi (FZ-08): linija između stanica, redni brojevi na novčićima,
   * ostala mesta izblede, a mapa se pomeri tako da se vidi cela tura.
   */
  protected selectTour(tour: Tour): void {
    if (!this.map) {
      return;
    }
    this.clearTour();
    this.tourMinimized.set(false);
    this.activeTour.set(tour);

    // Stanice moraju da se vide, i kada je njihova kategorija bila isključena
    const hidden = new Set(this.hiddenCategories());
    const stopCategories = this.pois()
      .filter((p) => tour.poiIds.includes(p.id))
      .map((p) => p.categoryId);
    if (stopCategories.some((id) => hidden.delete(id))) {
      this.hiddenCategories.set(hidden);
      this.applyFilter();
    }

    const points = routePoints(tour, this.pois());
    this.routeLayer = createRouteLayer(points).addTo(this.map);
    this.mapContainer().nativeElement.classList.add('tour-active');
    this.markTourStops();

    if (points.length > 0) {
      const size = this.map.getSize();
      const narrow = isNarrowScreen();
      // Na telefonu je gore kartuša, a dole list sa turom: tura se smešta između njih
      this.map.fitBounds(L.latLngBounds(points), {
        maxZoom: 17,
        // Na telefonu je kartuša sklopljena dok je list otvoren
        paddingTopLeft: [40, narrow ? VISINA_SKLOPLJENE_KARTUSE : 40],
        // Na širokom ekranu je list desno, pa se tura smešta levo od njega
        paddingBottomRight: narrow ? [40, size.y * VISINA_LISTA_TURE + 24] : [470, 40],
      });
    }
    this.focusTourPanel();
  }

  /**
   * Prelazi na stanicu obilaska (FZ-09) i pomera mapu do nje, u deo mape koji list ne pokriva.
   * `undefined` završava obilazak i vraća pregled ture.
   */
  protected goToStop(index: number | undefined): void {
    const tour = this.activeTour();
    if (!tour || !this.map) {
      return;
    }
    const poiId = index === undefined ? undefined : tour.poiIds[index];
    const poi = this.pois().find((p) => p.id === poiId);
    this.tourStop.set(poi ? index : undefined);
    this.tourMinimized.set(false);
    this.markTourStops();
    if (!poi) {
      this.focusTourPanel();
      return;
    }

    const zoom = Math.max(this.map.getZoom(), ZUM_ZA_MESTO);
    const size = this.map.getSize();
    let offset: L.PointTuple = [235, 0];
    if (isNarrowScreen()) {
      // Stanica ide na sredinu pojasa između sklopljene kartuše i uske trake obilaska
      const visibleTop = VISINA_SKLOPLJENE_KARTUSE;
      const visibleBottom = size.y - VISINA_TRAKE;
      offset = [0, size.y / 2 - (visibleTop + visibleBottom) / 2];
    }
    const center = this.map.project([poi.lat, poi.lng], zoom).add(offset);
    this.map.setView(this.map.unproject(center, zoom), zoom);
  }

  /** Vraća listu svih tura i sklanja izabranu turu sa mape. */
  protected backToTours(): void {
    this.clearTour();
    this.focusTourPanel();
  }

  /** Sklanja liniju ture, redne brojeve i bleđenje ostalih mesta. */
  private clearTour(): void {
    this.routeLayer?.remove();
    this.routeLayer = undefined;
    this.activeTour.set(undefined);
    this.tourStop.set(undefined);
    this.mapContainer().nativeElement.classList.remove('tour-active');
    this.markTourStops();
  }

  /**
   * Stanicama izabrane ture daje značku sa rednim brojem, ostalim markerima je sklanja.
   * Poziva se i posle filtera, jer Leaflet ponovo pravi element markera kada se vrati na mapu.
   */
  private markTourStops(): void {
    const tour = this.activeTour();
    const order = tour?.poiIds ?? [];
    const current = this.tourStop();
    const emperor = this.emperorOf(tour);
    for (const [poiId, entry] of this.entryByPoiId) {
      const index = order.indexOf(poiId);
      const element = entry.marker.getElement();
      // Na turi sa carem značka je njegov novčić (osvojen) ili prazan otisak (FZ-18)
      let coin: string | undefined;
      if (tour && emperor && index >= 0) {
        const label = String(index + 1);
        const seed = `${tour.id}:${poiId}`;
        coin = this.treasury.has(tour.id, poiId)
          ? coinSvg({ size: 26, metal: emperor.metal, center: label, seed })
          : imprintSvg(26, label, seed);
      }
      setStopBadge(element, index >= 0 ? index + 1 : undefined, coin);
      // Trenutna stanica obilaska je istaknuta
      element?.classList.toggle('is-current', current !== undefined && index === current);
    }
  }

  /** Car kome je tura posvećena, ako postoji u `emperors.json`. */
  private emperorOf(tour: Tour | undefined): Emperor | undefined {
    return tour?.emperorId ? this.emperors().find((e) => e.id === tour.emperorId) : undefined;
  }

  /**
   * Osvaja novčiće svih stanica tura sa carem koje su na najviše 50 m od tačke (FZ-18).
   * Za poslednji novi novčić prikazuje poruku „Iskovan novčić!”, a ako je time zbirka
   * kompletna, poruka javlja i carski zlatnik.
   */
  private collectCoinsNear(lat: number, lng: number): void {
    const byId = new Map(this.pois().map((p) => [p.id, p]));
    for (const tour of this.tours()) {
      const emperor = this.emperorOf(tour);
      if (!emperor) {
        continue;
      }
      for (const poiId of tour.poiIds) {
        const poi = byId.get(poiId);
        if (!poi || distanceMeters({ lat, lng }, poi) > RAZDALJINA_ZA_NOVCIC) {
          continue;
        }
        if (this.treasury.earn(tour.id, poiId)) {
          this.showCoinToast({
            emperor,
            place: this.i18n.text(poi.name),
            center: String(tour.poiIds.indexOf(poiId) + 1),
            seed: `${tour.id}:${poiId}`,
            count: this.treasury.countFor(tour),
            total: tour.poiIds.length,
            complete: this.treasury.isComplete(tour),
          });
        }
      }
    }
  }

  /** Prikazuje poruku o novčiću, koja sama nestaje posle nekoliko sekundi. */
  private showCoinToast(toast: CoinToast): void {
    clearTimeout(this.coinToastTimer);
    this.coinToast.set(toast);
    this.coinToastTimer = setTimeout(() => this.coinToast.set(undefined), TRAJANJE_PORUKE);
  }

  /** Posle prikaza stavlja fokus na naslov lista sa turama. */
  private focusTourPanel(): void {
    afterNextRender(() => this.tourPanel()?.focusTitle(), { injector: this.injector });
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
    this.collectCoinsNear(latlng[0], latlng[1]);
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
  private showLocationMessage(message: MessageKey): void {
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
    // Sredina pojasa između sklopljene kartuše i niskog kartona
    const visibleCenterY = (VISINA_SKLOPLJENE_KARTUSE + height * (1 - VISINA_KARTONA)) / 2;
    const point = this.map.latLngToContainerPoint([poi.lat, poi.lng]);
    this.map.panBy([0, point.y - visibleCenterY]);
  }

  /**
   * Dodir na praznu mapu zatvara karton. Na telefonu radi kao „×”: karton otvoren iz ture
   * ili liste se zatvara zajedno sa listom, a uz to se zatvaraju spisak tura i „U blizini”,
   * dok se izabrana tura spušta na usku traku. Traka obilaska ostaje.
   */
  private onMapTap(): void {
    if (this.selected()) {
      if (this.narrow() && this.detailDismissible()) {
        this.dismissDetail();
      } else {
        this.clearSelection(false);
      }
      return;
    }
    if (!this.narrow()) {
      return;
    }
    if (this.nearbyOpen()) {
      this.closeNearby();
    } else if (this.toursOpen() && !this.activeTour()) {
      this.closeTours();
    } else if (this.toursOpen() && this.tourStop() === undefined) {
      this.tourMinimized.set(true);
    }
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
      // Bez tura mapa i dalje radi, samo se dugme „Ture" ne prikazuje
      tours: this.content.getTours().pipe(catchError(() => of([] as Tour[]))),
      // Bez careva ture rade, samo nema riznice
      emperors: this.content.getEmperors().pipe(catchError(() => of([] as Emperor[]))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ categories, pois, tours, emperors }) => {
          this.pois.set(pois);
          this.categories.set(categories);
          this.tours.set(tours);
          this.emperors.set(emperors);
          this.showMarkers(categories, pois);
          this.legend.set(buildLegend(categories, pois));
          this.applyLanguage();
          this.markFavorites();
          this.openPlaceFromAddress(pois);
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
        icon: createPoiIcon(category, { label: this.i18n.text(poi.name), index }),
        title: this.i18n.text(poi.name),
        alt: this.i18n.text(poi.name),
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
    this.markTourStops();
    this.markFavorites();
    this.updateLabels();
  }

  /**
   * Novčićima sačuvanih mesta dodaje zlatan lovorov venac (FZ-14), ostalima ga sklanja.
   * Kao i redni brojevi tura, poziva se i posle filtera, jer Leaflet ponovo pravi element markera.
   */
  private markFavorites(): void {
    const saved = this.favorites.ids();
    for (const [poiId, entry] of this.entryByPoiId) {
      const element = entry.marker.getElement();
      const coin = element?.querySelector('.coin');
      if (!element || !coin) {
        continue;
      }
      const isSaved = saved.has(poiId);
      element.classList.toggle('is-favorite', isSaved);
      const badge = coin.querySelector('.laurel-badge');
      if (isSaved && !badge) {
        coin.insertAdjacentHTML('afterbegin', laurelBadgeSvg());
      } else if (!isSaved) {
        badge?.remove();
      }
    }
  }

  /** Otvara panel za izabrano mesto, ističe njegov marker i stavlja fokus na naslov panela. */
  private select(selection: Selection): void {
    this.selected()?.marker.getElement()?.classList.remove('is-selected');
    selection.marker.getElement()?.classList.add('is-selected');
    this.selected.set(selection);
    // Probni režim (samo dok se razvija): klik na stanicu izabrane ture osvaja njen novčić
    if (isDevMode() && this.activeTour()?.poiIds.includes(selection.poi.id)) {
      this.collectCoinsNear(selection.poi.lat, selection.poi.lng);
    }
    // Adresa pokazuje otvoreno mesto, bez novog unosa u istoriji pregledača
    this.location.replaceState(PUTANJA_MESTA + encodeURIComponent(selection.poi.id));
    this.keepVisibleAboveSheet(selection.poi);
    this.updateLabels();
    afterNextRender(() => this.detail()?.focusTitle(), { injector: this.injector });
  }

  /**
   * Ako je aplikacija otvorena preko linka na mesto (`/mesto/carska-palata`), otvara to mesto.
   * Nepoznata oznaka (npr. obrisano mesto) samo vraća adresu na početnu.
   */
  private openPlaceFromAddress(pois: readonly Poi[]): void {
    const id = poiIdFromPath(this.location.path());
    if (id === undefined) {
      return;
    }
    const poi = pois.find((p) => p.id === id);
    if (poi) {
      this.goToPoi(poi);
    } else {
      this.location.replaceState('/');
    }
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
    this.location.replaceState('/');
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

/** Atribucija OpenStreetMap podloge; `contributors` je reč „saradnici” na jeziku interfejsa. */
function osmAttribution(contributors: string): string {
  return `&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> ${contributors}`;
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
