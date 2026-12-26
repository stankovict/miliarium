import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Category, Poi, PoiImage } from '../models/content';
import { FavoritesService } from '../favorites/favorites.service';
import { PoiDetail } from './poi-detail';

describe('PoiDetail', () => {
  let fixture: ComponentFixture<PoiDetail>;

  const category: Category = {
    id: 'istorija',
    name: { sr: 'Istorija', en: 'History' },
    icon: 'columns',
    color: '#b4492b',
  };

  const minimalPoi: Poi = {
    id: 'carska-palata',
    name: { sr: 'Carska palata', en: 'Imperial Palace' },
    categoryId: 'istorija',
    lat: 44.9686,
    lng: 19.6118,
    shortDescription: { sr: 'Kratak opis.', en: 'Short description.' },
  };

  const image = (src: string, kind?: PoiImage['kind']): PoiImage => ({
    src,
    alt: { sr: `Opis ${src}`, en: src },
    author: 'Autor',
    license: 'CC BY 4.0',
    kind,
  });

  const render = async (poi: Poi, withCategory = true) => {
    fixture = TestBed.createComponent(PoiDetail);
    fixture.componentRef.setInput('poi', poi);
    fixture.componentRef.setInput('category', withCategory ? category : undefined);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [PoiDetail] }).compileComponents();
  });

  it('prikazuje naziv, kategoriju, novčić i kratak opis', async () => {
    const el = await render(minimalPoi);
    expect(el.querySelector('h2')?.textContent).toContain('Carska palata');
    expect(el.querySelector('.card__kicker')?.textContent).toContain('Istorija');
    expect(el.querySelector('.card__head app-coin-mark')).not.toBeNull();
    expect(el.querySelector('.card__lede')?.textContent).toContain('Kratak opis.');
  });

  it('bez fotografije nema luka, pa karton počinje nazivom', async () => {
    const el = await render(minimalPoi);
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('app-arch-figure')).toBeNull();
    expect(el.textContent).not.toContain('Fotografija ovog mesta još nije dodata.');
    expect(el.querySelector('.card__title')).not.toBeNull();
  });

  it('ne prikazuje polja koja mesto nema', async () => {
    const el = await render(minimalPoi);
    expect(el.querySelector('.card__facts')).toBeNull();
    expect(el.querySelector('.card__body')).toBeNull();
    expect(el.querySelector('a.card__link:not(.card__link--route)')).toBeNull();
    expect(el.querySelector('.card__drawing')).toBeNull();
  });

  it('sliku bez polja kind prikazuje kao fotografiju, sa autorom i licencom', async () => {
    const el = await render({ ...minimalPoi, images: [image('a.jpg')] });
    expect(el.querySelector('.arch img')?.getAttribute('src')).toBe('a.jpg');
    expect(el.querySelector('.arch__tag')).toBeNull();
    expect(el.querySelector('.arch__sketch')).toBeNull();
    // Luk je ispod naziva i kratkog opisa
    const order = [...el.querySelectorAll('.card__title, .card__lede, app-arch-figure')].map(
      (node) => node.tagName.toLowerCase() + (node.className ? '.' + node.className : ''),
    );
    expect(order.at(-1)).toBe('app-arch-figure');
    expect(el.querySelector('.arch__credit')?.textContent).toContain('CC BY 4.0');
  });

  it('rekonstrukciju prikazuje odvojeno, sa oznakom', async () => {
    const el = await render({
      ...minimalPoi,
      images: [image('rek.png', 'rekonstrukcija'), image('foto.jpg', 'fotografija')],
    });
    expect(el.querySelector('.arch img')?.getAttribute('src')).toBe('foto.jpg');
    const drawing = el.querySelector('.card__drawing') as HTMLElement;
    expect(drawing.querySelector('img')?.getAttribute('src')).toBe('rek.png');
    expect(drawing.querySelector('.card__tag')?.textContent).toContain('Rekonstrukcija');
  });

  it('ilustracija bez fotografije: bez luka, ilustracija sa oznakom', async () => {
    const el = await render({ ...minimalPoi, images: [image('ilu.png', 'ilustracija')] });
    expect(el.querySelector('app-arch-figure')).toBeNull();
    expect(el.querySelector('.card__drawing .card__tag')?.textContent).toContain('Ilustracija');
  });

  it('prikazuje adresu, radno vreme, ulaznicu, opis i sajt kada postoje', async () => {
    const el = await render({
      ...minimalPoi,
      description: { sr: 'Duži opis.', en: 'Longer description.' },
      address: 'Trg 1',
      openingHours: { sr: '9–17', en: '9–17' },
      ticket: { sr: 'Besplatno', en: 'Free' },
      website: 'https://example.org',
    });
    const facts = el.querySelector('.card__facts')?.textContent ?? '';
    expect(facts).toContain('Trg 1');
    expect(facts).toContain('9–17');
    expect(facts).toContain('Besplatno');
    expect(el.querySelector('.card__body')?.textContent).toContain('Duži opis.');
    expect(el.querySelector('a.card__link:not(.card__link--route)')?.getAttribute('href')).toBe(
      'https://example.org',
    );
  });

  it('radi i kada kategorija ne postoji', async () => {
    const el = await render(minimalPoi, false);
    expect(el.querySelector('.card__kicker')?.textContent).toContain('Mesto');
  });

  it('javlja zatvaranje na dugme „zatvori”', async () => {
    const el = await render(minimalPoi);
    let closed = false;
    fixture.componentInstance.closed.subscribe(() => (closed = true));
    (el.querySelector('.card__close') as HTMLButtonElement).click();
    expect(closed).toBe(true);
  });

  it('javlja zatvaranje na taster Esc', async () => {
    const el = await render(minimalPoi);
    let closed = false;
    fixture.componentInstance.closed.subscribe(() => (closed = true));
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(closed).toBe(true);
  });

  it('dugme za zatvaranje podrazumevano piše „zatvori”, a može i drugačije', async () => {
    const el = await render(minimalPoi);
    const close = () => el.querySelector('.card__close') as HTMLButtonElement;
    expect(close().textContent?.trim()).toBe('zatvori');

    fixture.componentRef.setInput('closeLabel', '← nazad na turu');
    await fixture.whenStable();
    expect(close().textContent?.trim()).toBe('← nazad na turu');
  });

  it('dugme „Kako stići” otvara Google mape do mesta u novoj kartici', async () => {
    const el = await render(minimalPoi);
    const link = el.querySelector('.card__link--route') as HTMLAnchorElement;
    expect(link.textContent?.trim()).toBe('Kako stići ↗');
    expect(link.getAttribute('href')).toContain('google.com/maps/dir/?api=1&destination=');
    expect(link.getAttribute('href')).toContain(`${minimalPoi.lat},${minimalPoi.lng}`);
    expect(link.getAttribute('target')).toBe('_blank');
  });

  describe('Podeli (FZ-15)', () => {
    afterEach(() => {
      Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    });

    it('na telefonu otvara sistemski meni sa linkom na mesto', async () => {
      const share = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'share', { configurable: true, value: share });
      const el = await render(minimalPoi);
      (el.querySelector('.card__link--share') as HTMLButtonElement).click();
      await Promise.resolve();

      expect(share).toHaveBeenCalledTimes(1);
      expect(share.mock.calls[0][0].url).toBe(`${location.origin}/mesto/${minimalPoi.id}`);
    });

    it('bez sistemskog menija kopira link i to potvrdi na dugmetu', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
      const el = await render(minimalPoi);
      const button = el.querySelector('.card__link--share') as HTMLButtonElement;
      expect(button.textContent?.trim()).toBe('Podeli');

      button.click();
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
      expect(writeText).toHaveBeenCalledWith(`${location.origin}/mesto/${minimalPoi.id}`);
      expect(button.textContent?.trim()).toBe('Link je kopiran ✓');
    });
  });

  it('dugme „Sačuvaj” čuva mesto među omiljenima i menja natpis (FZ-14)', async () => {
    const el = await render(minimalPoi);
    const button = el.querySelector('.card__link--save') as HTMLButtonElement;
    expect(button.textContent?.trim()).toBe('Sačuvaj');
    expect(button.getAttribute('aria-pressed')).toBe('false');

    button.click();
    await fixture.whenStable();
    expect(button.textContent?.trim()).toBe('Sačuvano');
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(TestBed.inject(FavoritesService).has(minimalPoi.id)).toBe(true);

    button.click();
    await fixture.whenStable();
    expect(TestBed.inject(FavoritesService).has(minimalPoi.id)).toBe(false);
  });
});
