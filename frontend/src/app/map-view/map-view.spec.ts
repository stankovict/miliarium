import { Location } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Category, Emperor, Poi, Tour } from '../models/content';
import { FavoritesService } from '../favorites/favorites.service';
import { LanguageService } from '../i18n/language.service';
import { TreasuryService } from '../treasury/treasury.service';
import { ContentService } from '../services/content.service';
import { MapView, buildLegend } from './map-view';

describe('MapView', () => {
  let component: MapView;
  let fixture: ComponentFixture<MapView>;

  const categories: Category[] = [
    { id: 'istorija', name: { sr: 'Istorija', en: 'History' }, icon: 'columns', color: '#a4472a' },
    { id: 'smestaj', name: { sr: 'Smeštaj', en: 'Accommodation' }, icon: 'bed', color: '#3e4a57' },
  ];

  const pois: Poi[] = [
    {
      id: 'prvo',
      name: { sr: 'Prvo mesto', en: 'First place' },
      categoryId: 'istorija',
      lat: 44.97,
      lng: 19.61,
      shortDescription: { sr: 'Opis', en: 'Description' },
    },
    {
      id: 'drugo',
      name: { sr: 'Drugo mesto', en: 'Second place' },
      categoryId: 'nepostojeca',
      lat: 44.96,
      lng: 19.62,
      shortDescription: { sr: 'Opis', en: 'Description' },
    },
  ];

  const tours: Tour[] = [
    {
      id: 'probna',
      name: { sr: 'Probna tura', en: 'Test tour' },
      description: { sr: 'Opis ture', en: 'Tour description' },
      mode: 'walk',
      poiIds: ['drugo', 'prvo'],
      durationMin: 30,
      distanceKm: 1.5,
    },
  ];

  // Car za probnu zbirku novčića; njegova tura je „vožnjom”, pa ne menja redosled pešačkih tura
  const emperors: Emperor[] = [
    {
      id: 'prob',
      name: { sr: 'Prob', en: 'Probus' },
      reign: '276–282',
      metal: 'bronze',
      legend: 'IMP C M AVR PROBVS AVG',
      initial: 'P',
    },
  ];
  tours.push({
    id: 'carska',
    name: { sr: 'Tura cara Proba', en: 'Probus tour' },
    description: { sr: 'Opis', en: 'Description' },
    mode: 'drive',
    poiIds: ['prvo', 'drugo'],
    durationMin: 20,
    distanceKm: 2,
    emperorId: 'prob',
  });

  beforeEach(async () => {
    localStorage.removeItem('miliarium.riznica');
    await TestBed.configureTestingModule({
      imports: [MapView],
      providers: [
        {
          provide: ContentService,
          useValue: {
            getCategories: () => of(categories),
            getPois: () => of(pois),
            getTours: () => of(tours),
            getEmperors: () => of(emperors),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MapView);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('prikazuje po jedan marker za svako mesto', () => {
    const markers = fixture.nativeElement.querySelectorAll('.poi-marker');
    expect(markers.length).toBe(2);
  });

  it('daje markeru naziv mesta kao opis', () => {
    const marker = fixture.nativeElement.querySelector('.poi-marker') as HTMLElement;
    expect(marker.getAttribute('title')).toBe('Prvo mesto');
  });

  it('prikazuje koordinate centra grada u zaglavlju', () => {
    const coords = fixture.nativeElement.querySelector('.masthead__coords') as HTMLElement;
    expect(coords.textContent).toContain('44°58′35″ SGŠ');
  });

  it('u legendi prikazuje samo kategorije koje imaju mesta', () => {
    const names = [...fixture.nativeElement.querySelectorAll('.legend__name')].map(
      (el: Element) => el.textContent,
    );
    expect(names).toEqual(['Istorija']);
  });
  it('otvara panel sa detaljima kada se klikne marker', async () => {
    const marker = fixture.nativeElement.querySelector('.poi-marker') as HTMLElement;
    marker.click();
    await fixture.whenStable();

    const title = fixture.nativeElement.querySelector('app-poi-detail h2') as HTMLElement;
    expect(title.textContent).toContain('Prvo mesto');
    expect(marker.classList).toContain('is-selected');
  });

  it('zatvara panel i vraća fokus na marker', async () => {
    const marker = fixture.nativeElement.querySelector('.poi-marker') as HTMLElement;
    marker.click();
    await fixture.whenStable();

    (fixture.nativeElement.querySelector('.card__close') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('app-poi-detail')).toBeNull();
    expect(marker.classList).not.toContain('is-selected');
    expect(document.activeElement).toBe(marker);
  });

  it('klik na kategoriju u legendi sakriva njena mesta, a ponovni klik ih vraća', async () => {
    const toggle = fixture.nativeElement.querySelector('.legend__toggle') as HTMLButtonElement;
    toggle.click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelectorAll('.poi-marker').length).toBe(1);
    expect(toggle.getAttribute('aria-pressed')).toBe('false');

    toggle.click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelectorAll('.poi-marker').length).toBe(2);
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
  });

  it('dugme „Prikaži sve” vraća sva mesta', async () => {
    (fixture.nativeElement.querySelector('.legend__toggle') as HTMLButtonElement).click();
    await fixture.whenStable();

    const reset = fixture.nativeElement.querySelector('.legend__reset') as HTMLButtonElement;
    reset.click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelectorAll('.poi-marker').length).toBe(2);
    expect(fixture.nativeElement.querySelector('.legend__reset')).toBeNull();
  });

  it('zatvara panel kada se sakrije kategorija izabranog mesta', async () => {
    (fixture.nativeElement.querySelector('.poi-marker') as HTMLElement).click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-poi-detail')).not.toBeNull();

    (fixture.nativeElement.querySelector('.legend__toggle') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('app-poi-detail')).toBeNull();
  });

  it('mesto izabrano u pretrazi otvara panel, i kada je njegova kategorija bila isključena', async () => {
    (fixture.nativeElement.querySelector('.legend__toggle') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('.poi-marker').length).toBe(1);

    const input = fixture.nativeElement.querySelector('app-place-search input') as HTMLInputElement;
    input.value = 'prvo';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    (fixture.nativeElement.querySelector('.search__option') as HTMLElement).click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelectorAll('.poi-marker').length).toBe(2);
    const title = fixture.nativeElement.querySelector('app-poi-detail h2') as HTMLElement;
    expect(title.textContent).toContain('Prvo mesto');
  });

  it('na engleskom prevodi natpise pored novčića, dugmad i koordinate (FZ-10)', async () => {
    const i18n = TestBed.inject(LanguageService);
    i18n.setLang('en');
    fixture.detectChanges();
    await fixture.whenStable();

    const label = fixture.nativeElement.querySelector('.poi-label') as HTMLElement;
    expect(label.textContent).toBe('First place');
    expect(
      fixture.nativeElement.querySelector('.leaflet-control-zoom-in')?.getAttribute('title'),
    ).toBe('Zoom in');
    expect(fixture.nativeElement.querySelector('.masthead__coords')?.textContent).toContain(
      ' N · ',
    );
    expect(
      fixture.nativeElement.querySelector('.leaflet-control-attribution')?.textContent,
    ).toContain('contributors');

    i18n.setLang('sr');
    await fixture.whenStable();
  });

  it('novčić sačuvanog mesta dobija zlatan venac, i gubi ga kad se mesto skloni (FZ-14)', async () => {
    const favorites = TestBed.inject(FavoritesService);
    favorites.toggle('drugo');
    fixture.detectChanges();
    await fixture.whenStable();

    const markers = [...fixture.nativeElement.querySelectorAll('.poi-marker')] as HTMLElement[];
    expect(markers.map((m) => !!m.querySelector('.laurel-badge'))).toEqual([false, true]);

    favorites.toggle('drugo');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.laurel-badge')).toBeNull();
  });

  describe('link na mesto (FZ-15)', () => {
    it('otvoreno mesto se vidi u adresi, a zatvaranje je vraća na početnu', async () => {
      (fixture.nativeElement.querySelector('.poi-marker') as HTMLElement).click();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(TestBed.inject(Location).path()).toBe('/mesto/prvo');

      (fixture.nativeElement.querySelector('.card__close') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(TestBed.inject(Location).path()).toBe('');
    });
  });

  describe('ture (FZ-07, FZ-08)', () => {
    const toursButton = () =>
      fixture.nativeElement.querySelector('.masthead__tours') as HTMLButtonElement;

    async function render(): Promise<void> {
      fixture.detectChanges();
      await fixture.whenStable();
    }

    async function openFirstTour(): Promise<void> {
      toursButton().click();
      await render();
      (fixture.nativeElement.querySelector('app-tour-panel .tour') as HTMLButtonElement).click();
      await render();
    }

    it('dugme „Ture” otvara listu tura', async () => {
      toursButton().click();
      await render();

      const panel = fixture.nativeElement.querySelector('app-tour-panel') as HTMLElement;
      expect(panel.textContent).toContain('Probna tura');
      expect(toursButton().getAttribute('aria-expanded')).toBe('true');
    });

    it('izabrana tura dobija liniju i redne brojeve stanica redom obilaska', async () => {
      await openFirstTour();

      const badges = [...fixture.nativeElement.querySelectorAll('.poi-marker')].map(
        (m: Element) => m.querySelector('.stop-badge')?.textContent,
      );
      // „drugo” je prva stanica, „prvo” druga
      expect(badges).toEqual(['2', '1']);
      expect(fixture.nativeElement.querySelector('.leaflet-overlay-pane path')).toBeTruthy();
      expect(
        (fixture.nativeElement.querySelector('.map') as HTMLElement).classList.contains(
          'tour-active',
        ),
      ).toBe(true);
    });

    it('„sve ture” sklanja turu sa mape i vraća listu', async () => {
      await openFirstTour();
      (fixture.nativeElement.querySelector('app-tour-panel .link') as HTMLButtonElement).click();
      await render();

      expect(fixture.nativeElement.querySelector('.stop-badge')).toBeNull();
      expect(fixture.nativeElement.querySelector('app-tour-panel .tour')).toBeTruthy();
    });

    it('zatvaranje lista sklanja turu sa mape', async () => {
      await openFirstTour();
      (fixture.nativeElement.querySelector('app-tour-panel .pill') as HTMLButtonElement).click();
      await render();

      expect(fixture.nativeElement.querySelector('app-tour-panel')).toBeNull();
      expect(fixture.nativeElement.querySelector('.stop-badge')).toBeNull();
    });

    it('„×” na kartonu iz ture zatvara karton, a tura ostaje kao uska traka', async () => {
      await openFirstTour();
      (fixture.nativeElement.querySelector('app-tour-panel .stop') as HTMLButtonElement).click();
      await render();
      (fixture.nativeElement.querySelector('.card__dismiss') as HTMLButtonElement).click();
      await render();

      expect(fixture.nativeElement.querySelector('app-poi-detail')).toBeNull();
      const panel = fixture.nativeElement.querySelector('app-tour-panel') as HTMLElement;
      expect(panel.classList.contains('is-strip')).toBe(true);
      expect(fixture.nativeElement.querySelectorAll('.stop-badge').length).toBe(2);
    });

    it('u obilasku list ture ima usku traku sa stanicom', async () => {
      await openFirstTour();
      (fixture.nativeElement.querySelector('app-tour-panel .start') as HTMLButtonElement).click();
      await render();

      const panel = fixture.nativeElement.querySelector('app-tour-panel') as HTMLElement;
      expect(panel.classList.contains('is-strip')).toBe(true);
      expect(panel.querySelector('.walk-strip__name')?.textContent).toContain('Drugo mesto');
    });

    it('u obilasku ističe trenutnu stanicu i prelazi na sledeću (FZ-09)', async () => {
      await openFirstTour();
      const current = () =>
        [...fixture.nativeElement.querySelectorAll('.poi-marker.is-current')].map(
          (m: Element) => m.querySelector('.stop-badge')?.textContent,
        );

      (fixture.nativeElement.querySelector('app-tour-panel .start') as HTMLButtonElement).click();
      await render();
      expect(current()).toEqual(['1']);

      const next = fixture.nativeElement.querySelectorAll('app-tour-panel .nav .pill')[1];
      (next as HTMLButtonElement).click();
      await render();
      expect(current()).toEqual(['2']);
      expect(fixture.nativeElement.querySelector('.current__name')?.textContent).toBe('Prvo mesto');
    });

    it('klik na stanicu otvara njen karton, a tura ostaje na mapi', async () => {
      await openFirstTour();
      (fixture.nativeElement.querySelector('app-tour-panel .stop') as HTMLButtonElement).click();
      await render();

      const title = fixture.nativeElement.querySelector('.card__title') as HTMLElement;
      expect(title.textContent).toContain('Drugo mesto');
      expect(fixture.nativeElement.querySelectorAll('.stop-badge').length).toBe(2);
      // Dugme kaže kuda vodi, da povratak na turu ne bude iznenađenje
      const close = fixture.nativeElement.querySelector('.card__close') as HTMLButtonElement;
      expect(close.textContent?.trim()).toBe('← tura');

      close.click();
      await render();
      expect(fixture.nativeElement.querySelector('app-tour-panel .title')?.textContent).toBe(
        'Probna tura',
      );
    });
  });
  describe('u blizini (FZ-13)', () => {
    afterEach(() => {
      Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
    });

    function fakeLocation(ok: boolean): void {
      Object.defineProperty(navigator, 'geolocation', {
        configurable: true,
        value: {
          getCurrentPosition: (success: PositionCallback, error: PositionErrorCallback) =>
            ok
              ? success({
                  coords: { latitude: 44.9605, longitude: 19.6205 },
                } as GeolocationPosition)
              : error({ code: 1 } as GeolocationPositionError),
        },
      });
    }

    async function openNearby(): Promise<void> {
      (fixture.nativeElement.querySelector('.masthead__nearby') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();
    }

    const names = () =>
      [...fixture.nativeElement.querySelectorAll('app-nearby-panel .place__name')].map(
        (n: Element) => n.textContent?.trim(),
      );

    it('sa lokacijom prikazuje mesta od najbližeg', async () => {
      fakeLocation(true);
      await openNearby();
      // Korisnik je bliže „Drugom mestu” (44.96, 19.62)
      expect(names()).toEqual(['Drugo mesto', 'Prvo mesto']);
    });

    it('bez dozvole prikazuje poruku i mesta po nazivu', async () => {
      fakeLocation(false);
      await openNearby();
      const note = fixture.nativeElement.querySelector('app-nearby-panel .note') as HTMLElement;
      expect(note.textContent).toContain('odbijen');
      expect(names()).toEqual(['Drugo mesto', 'Prvo mesto']);
    });

    it('karton otvoren iz liste se zatvara povratkom na listu', async () => {
      fakeLocation(true);
      await openNearby();
      (fixture.nativeElement.querySelector('app-nearby-panel .place') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      const close = fixture.nativeElement.querySelector('.card__close') as HTMLButtonElement;
      expect(close.textContent?.trim()).toBe('← lista');
      close.click();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('app-nearby-panel')).toBeTruthy();
    });

    it('otvaranje tura zatvara list „U blizini”', async () => {
      fakeLocation(true);
      await openNearby();
      (fixture.nativeElement.querySelector('.masthead__tours') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('app-nearby-panel')).toBeNull();
      expect(fixture.nativeElement.querySelector('app-tour-panel')).toBeTruthy();
    });
  });

  describe('novčići careva (FZ-18, FZ-19)', () => {
    afterEach(() => {
      Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
    });

    it('na 50 m od stanice osvaja novčić i prikazuje poruku', async () => {
      // Korisnik stoji tačno na „Prvom mestu”, prvoj stanici ture cara Proba
      Object.defineProperty(navigator, 'geolocation', {
        configurable: true,
        value: {
          getCurrentPosition: (ok: PositionCallback) =>
            ok({ coords: { latitude: 44.97, longitude: 19.61 } } as GeolocationPosition),
        },
      });
      (fixture.nativeElement.querySelector('.masthead__nearby') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(TestBed.inject(TreasuryService).has('carska', 'prvo')).toBe(true);
      expect(TestBed.inject(TreasuryService).has('carska', 'drugo')).toBe(false);
      const toast = fixture.nativeElement.querySelector('.coin-toast') as HTMLElement;
      expect(toast.textContent).toContain('Iskovan novčić!');
      expect(toast.textContent).toContain('Prob · Prvo mesto · 1/2');
    });

    it('na turi sa carem značke stanica su novčić ili prazan otisak', async () => {
      TestBed.inject(TreasuryService).earn('carska', 'drugo');
      (fixture.nativeElement.querySelector('.masthead__tours') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();
      const tourButtons = fixture.nativeElement.querySelectorAll('app-tour-panel .tour');
      (tourButtons[1] as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      const badges = [
        ...fixture.nativeElement.querySelectorAll('.stop-badge--coin'),
      ] as HTMLElement[];
      expect(badges.length).toBe(2);
      // „Prvo mesto” još nije osvojeno (otisak), „Drugo mesto” jeste (novčić)
      const empty = badges.map((b) => !!b.querySelector('.roman-coin--empty'));
      expect(empty).toEqual([true, false]);
    });

    it('lista tura ima red riznice sa brojem osvojenih novčića', async () => {
      TestBed.inject(TreasuryService).earn('carska', 'prvo');
      (fixture.nativeElement.querySelector('.masthead__tours') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      const summary = fixture.nativeElement.querySelector('app-treasury-summary') as HTMLElement;
      expect(summary.textContent).toContain('1 od 2 novčića');
      expect(fixture.nativeElement.textContent).toContain('· 1/2');
    });
  });

  describe('lokacija korisnika (FZ-06)', () => {
    let success: PositionCallback | undefined;
    let failure: PositionErrorCallback | undefined | null;
    const clearWatch = vi.fn();

    const locateButton = () =>
      fixture.nativeElement.querySelector('.locate__button') as HTMLAnchorElement;

    beforeEach(() => {
      success = undefined;
      failure = undefined;
      clearWatch.mockClear();
      Object.defineProperty(navigator, 'geolocation', {
        configurable: true,
        value: {
          watchPosition: (ok: PositionCallback, err?: PositionErrorCallback | null) => {
            success = ok;
            failure = err;
            return 7;
          },
          clearWatch,
        },
      });
    });

    afterEach(() => {
      Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
    });

    it('ne traži lokaciju dok korisnik ne klikne dugme', () => {
      expect(success).toBeUndefined();
    });

    it('posle klika prikazuje tačku na mestu korisnika', () => {
      locateButton().click();
      success?.({
        coords: { latitude: 44.97, longitude: 19.61, accuracy: 20 },
      } as GeolocationPosition);

      expect(fixture.nativeElement.querySelector('.user-location')).toBeTruthy();
      expect(locateButton().getAttribute('aria-pressed')).toBe('true');
    });

    it('drugi klik prekida praćenje i sklanja tačku', () => {
      locateButton().click();
      success?.({
        coords: { latitude: 44.97, longitude: 19.61, accuracy: 20 },
      } as GeolocationPosition);
      locateButton().click();

      expect(clearWatch).toHaveBeenCalledWith(7);
      expect(fixture.nativeElement.querySelector('.user-location')).toBeNull();
    });

    it('kada je dozvola odbijena, prikazuje poruku i mapa i dalje radi', async () => {
      locateButton().click();
      failure?.({ code: 1 } as GeolocationPositionError);
      fixture.detectChanges();
      await fixture.whenStable();

      const notice = fixture.nativeElement.querySelector('.map-notice') as HTMLElement;
      expect(notice.textContent).toContain('odbijen');
      expect(fixture.nativeElement.querySelectorAll('.poi-marker').length).toBe(2);
    });

    it('dugme „u redu” zatvara poruku', async () => {
      locateButton().click();
      failure?.({ code: 2 } as GeolocationPositionError);
      fixture.detectChanges();
      await fixture.whenStable();

      (fixture.nativeElement.querySelector('.map-notice__close') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.map-notice')).toBeNull();
    });
  });
});

describe('buildLegend', () => {
  it('broji mesta po kategoriji', () => {
    const categories: Category[] = [
      { id: 'a', name: { sr: 'A', en: 'A' }, icon: 'info', color: '#000' },
    ];
    const poi = (id: string): Poi => ({
      id,
      name: { sr: id, en: id },
      categoryId: 'a',
      lat: 0,
      lng: 0,
      shortDescription: { sr: '', en: '' },
    });
    expect(buildLegend(categories, [poi('x'), poi('y')])).toEqual([
      { category: categories[0], count: 2 },
    ]);
  });
});
