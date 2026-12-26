import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Poi } from '../models/content';
import { PlaceSearch } from './place-search';

describe('PlaceSearch', () => {
  let fixture: ComponentFixture<PlaceSearch>;
  let el: HTMLElement;
  let input: HTMLInputElement;
  let picked: Poi[];

  const poi = (id: string, name: string): Poi => ({
    id,
    name: { sr: name, en: name },
    categoryId: 'istorija',
    lat: 0,
    lng: 0,
    shortDescription: { sr: '', en: '' },
  });
  const pois = [poi('palata', 'Carska palata'), poi('muzej', 'Muzej Srema')];

  /** Upisuje tekst u polje kao korisnik. */
  const type = async (text: string) => {
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };

  /** Pritiska taster u polju. */
  const press = async (key: string) => {
    input.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [PlaceSearch] }).compileComponents();
    fixture = TestBed.createComponent(PlaceSearch);
    fixture.componentRef.setInput('pois', pois);
    picked = [];
    fixture.componentInstance.picked.subscribe((p) => picked.push(p));
    await fixture.whenStable();
    el = fixture.nativeElement;
    input = el.querySelector('input') as HTMLInputElement;
  });

  it('bez teksta ne prikazuje listu', () => {
    expect(el.querySelector('[role="listbox"]')).toBeNull();
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  it('prikazuje mesta čiji naziv sadrži uneti tekst', async () => {
    await type('pala');
    const options = el.querySelectorAll('[role="option"]');
    expect(options.length).toBe(1);
    expect(options[0].textContent).toContain('Carska palata');
    expect(input.getAttribute('aria-expanded')).toBe('true');
  });

  it('javlja poruku kada nema rezultata', async () => {
    await type('beograd');
    expect(el.querySelector('.search__empty')?.textContent).toContain('beograd');
  });

  it('klik na rezultat javlja mesto i prazni polje', async () => {
    await type('muz');
    (el.querySelector('.search__option') as HTMLElement).click();
    await fixture.whenStable();
    expect(picked.map((p) => p.id)).toEqual(['muzej']);
    expect(input.value).toBe('');
    expect(el.querySelector('[role="listbox"]')).toBeNull();
  });

  it('Enter bira prvi rezultat', async () => {
    await type('a');
    await press('Enter');
    expect(picked.length).toBe(1);
  });

  it('strelice pomeraju istaknuti rezultat, a Enter bira njega', async () => {
    await type('a'); // oba naziva sadrže „a”
    await press('ArrowDown');
    await press('ArrowDown');
    const active = el.querySelector('.search__option--active') as HTMLElement;
    expect(input.getAttribute('aria-activedescendant')).toBe(active.id);
    await press('Enter');
    expect(picked[0].name.sr).toBe(active.textContent?.trim());
  });

  it('Esc prazni polje', async () => {
    await type('pala');
    await press('Escape');
    expect(input.value).toBe('');
    expect(el.querySelector('[role="listbox"]')).toBeNull();
  });
});
