import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Poi } from '../models/content';
import { Masthead } from './masthead';

describe('Masthead', () => {
  let fixture: ComponentFixture<Masthead>;
  let el: HTMLElement;

  const poi: Poi = {
    id: 'palata',
    name: { sr: 'Carska palata', en: 'Imperial Palace' },
    categoryId: 'istorija',
    lat: 0,
    lng: 0,
    shortDescription: { sr: '', en: '' },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Masthead] }).compileComponents();
    fixture = TestBed.createComponent(Masthead);
    fixture.componentRef.setInput('pois', [poi]);
    fixture.componentRef.setInput('coords', '44°58′35″ SGŠ · 19°36′44″ IGD');
    await fixture.whenStable();
    el = fixture.nativeElement;
  });

  it('prikazuje naslov SIRMIVM, a čitaču ekrana kaže „Sirmijum”', () => {
    const h1 = el.querySelector('h1') as HTMLElement;
    expect(h1.textContent).toContain('SIRMIVM');
    expect(h1.querySelector('.visually-hidden')?.textContent).toBe('Sirmijum');
  });

  it('prikazuje naziv aplikacije Miliarium i verziju 1.0 „Probus”', () => {
    const kicker = el.querySelector('.masthead__kicker')?.textContent;
    expect(kicker).toContain('Miliarium');
    expect(el.querySelector('.masthead__version')?.textContent).toBe('1.0 · Probus');
  });

  it('prikazuje logo Miliarium preko ugla, bez opisa za čitač ekrana (samo ukras)', () => {
    const logo = el.querySelector('.masthead__seal') as HTMLImageElement;
    expect(logo.getAttribute('src')).toBe('favicon.svg');
    expect(logo.getAttribute('alt')).toBe('');
  });

  it('ispod naslova prikazuje koordinate centra prikaza', () => {
    expect(el.querySelector('.masthead__coords')?.textContent).toContain('SGŠ');
    expect(el.textContent).not.toContain('Sremska Mitrovica');
  });

  it('javlja mesto izabrano u pretrazi', async () => {
    const picked: Poi[] = [];
    fixture.componentInstance.picked.subscribe((p) => picked.push(p));

    const input = el.querySelector('input') as HTMLInputElement;
    input.value = 'palata';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    (el.querySelector('.search__option') as HTMLElement).click();

    expect(picked.map((p) => p.id)).toEqual(['palata']);
  });

  it('dugme „Ture” se prikazuje samo kada ture postoje i javlja klik', () => {
    expect(el.querySelector('.masthead__tours')).toBeNull();

    fixture.componentRef.setInput('toursAvailable', true);
    fixture.detectChanges();
    let clicks = 0;
    fixture.componentInstance.toursToggle.subscribe(() => clicks++);
    (el.querySelector('.masthead__tours') as HTMLButtonElement).click();
    expect(clicks).toBe(1);
  });

  it('prekidač SR · EN menja jezik', async () => {
    const [sr, en] = [...el.querySelectorAll('.masthead__lang button')] as HTMLButtonElement[];
    expect(sr.getAttribute('aria-pressed')).toBe('true');

    en.click();
    await fixture.whenStable();
    expect(en.getAttribute('aria-pressed')).toBe('true');
    expect(el.querySelector('.visually-hidden')?.textContent).toBe('Sirmium');

    sr.click();
    await fixture.whenStable();
  });

  it('kartuša se sklapa na naslov i ponovo otvara', async () => {
    const toggle = el.querySelector('.masthead__collapse') as HTMLButtonElement;
    toggle.click();
    await fixture.whenStable();
    expect(el.querySelector('.masthead__title')).toBeTruthy();
    expect(el.querySelector('app-place-search')).toBeNull();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');

    toggle.click();
    await fixture.whenStable();
    expect(el.querySelector('app-place-search')).toBeTruthy();
  });

  it('sama se sklapa dok je otvoren list, a strelica je ipak može otvoriti', async () => {
    fixture.componentRef.setInput('folded', true);
    await fixture.whenStable();
    expect(el.querySelector('app-place-search')).toBeNull();

    (el.querySelector('.masthead__collapse') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(el.querySelector('app-place-search')).toBeTruthy();

    fixture.componentRef.setInput('folded', false);
    await fixture.whenStable();
    expect(el.querySelector('app-place-search')).toBeTruthy();
  });
});
