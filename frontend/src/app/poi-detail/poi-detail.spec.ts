import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Category, Poi } from '../models/content';
import { PoiDetail } from './poi-detail';

describe('PoiDetail', () => {
  let fixture: ComponentFixture<PoiDetail>;

  const category: Category = {
    id: 'istorija',
    name: { sr: 'Istorija', en: 'History' },
    icon: 'columns',
    color: '#a4472a',
  };

  const minimalPoi: Poi = {
    id: 'carska-palata',
    name: { sr: 'Carska palata', en: 'Imperial Palace' },
    categoryId: 'istorija',
    lat: 44.9686,
    lng: 19.6118,
    shortDescription: { sr: 'Kratak opis.', en: 'Short description.' },
  };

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

  it('prikazuje naziv, kategoriju, koordinate i kratak opis', async () => {
    const el = await render(minimalPoi);
    expect(el.querySelector('h2')?.textContent).toContain('Carska palata');
    expect(el.querySelector('.sheet__kicker')?.textContent).toContain('Istorija');
    expect(el.querySelector('.sheet__coords')?.textContent).toContain('SGŠ');
    expect(el.querySelector('.sheet__lede')?.textContent).toContain('Kratak opis.');
  });

  it('ne prikazuje polja koja mesto nema', async () => {
    const el = await render(minimalPoi);
    expect(el.querySelector('.sheet__facts')).toBeNull();
    expect(el.querySelector('figure')).toBeNull();
    expect(el.querySelector('.sheet__body')).toBeNull();
    expect(el.querySelector('.sheet__link')).toBeNull();
  });

  it('prikazuje adresu, radno vreme, ulaznicu, opis, fotografiju i sajt kada postoje', async () => {
    const el = await render({
      ...minimalPoi,
      description: { sr: 'Duži opis.', en: 'Longer description.' },
      address: 'Trg 1',
      openingHours: { sr: '9–17', en: '9–17' },
      ticket: { sr: 'Besplatno', en: 'Free' },
      website: 'https://example.org',
      images: [
        {
          src: 'images/a.jpg',
          alt: { sr: 'Pogled', en: 'View' },
          author: 'Autor',
          license: 'CC BY 4.0',
        },
      ],
    });
    const facts = el.querySelector('.sheet__facts')?.textContent ?? '';
    expect(facts).toContain('Trg 1');
    expect(facts).toContain('9–17');
    expect(facts).toContain('Besplatno');
    expect(el.querySelector('.sheet__body')?.textContent).toContain('Duži opis.');
    expect(el.querySelector('img')?.getAttribute('alt')).toBe('Pogled');
    expect(el.querySelector('figcaption')?.textContent).toContain('CC BY 4.0');
    expect(el.querySelector('.sheet__link')?.getAttribute('href')).toBe('https://example.org');
  });

  it('radi i kada kategorija ne postoji', async () => {
    const el = await render(minimalPoi, false);
    expect(el.querySelector('.sheet__kicker')?.textContent).toContain('Mesto');
  });

  it('javlja zatvaranje na dugme „Zatvori”', async () => {
    const el = await render(minimalPoi);
    let closed = false;
    fixture.componentInstance.closed.subscribe(() => (closed = true));
    (el.querySelector('.sheet__close') as HTMLButtonElement).click();
    expect(closed).toBe(true);
  });

  it('javlja zatvaranje na taster Esc', async () => {
    const el = await render(minimalPoi);
    let closed = false;
    fixture.componentInstance.closed.subscribe(() => (closed = true));
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(closed).toBe(true);
  });
});
