import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Category, Poi } from '../models/content';
import { NearbyPanel } from './nearby-panel';

describe('NearbyPanel', () => {
  let fixture: ComponentFixture<NearbyPanel>;
  let el: HTMLElement;

  const categories = [
    { id: 'istorija', name: { sr: 'Istorija', en: 'History' }, icon: 'columns', color: '#b4492b' },
  ] as Category[];
  const pois = [
    {
      id: 'daleko',
      name: { sr: 'Zasavica', en: 'Zasavica' },
      categoryId: 'istorija',
      lat: 44.9558,
      lng: 19.5061,
    },
    {
      id: 'blizu',
      name: { sr: 'Muzej', en: 'Museum' },
      categoryId: 'istorija',
      lat: 44.9705,
      lng: 19.6128,
    },
  ] as Poi[];

  const names = () => [...el.querySelectorAll('.place__name')].map((n) => n.textContent?.trim());

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [NearbyPanel] }).compileComponents();
    fixture = TestBed.createComponent(NearbyPanel);
    fixture.componentRef.setInput('pois', pois);
    fixture.componentRef.setInput('categories', categories);
    el = fixture.nativeElement;
  });

  it('dok se lokacija traži, to piše', async () => {
    fixture.componentRef.setInput('locating', true);
    await fixture.whenStable();
    expect(el.querySelector('.note')?.textContent).toContain('Tražim tvoju lokaciju');
  });

  it('sa lokacijom ređa od najbližeg i piše udaljenost', async () => {
    fixture.componentRef.setInput('origin', { lat: 44.9764, lng: 19.6123 });
    await fixture.whenStable();
    expect(names()).toEqual(['Muzej', 'Zasavica']);
    expect(el.querySelector('.place__dist')?.textContent).toBe('660 m');
  });

  it('bez lokacije prikazuje razlog i mesta po nazivu, bez udaljenosti', async () => {
    fixture.componentRef.setInput('error', 'locDenied');
    await fixture.whenStable();
    expect(el.querySelector('.note')?.textContent).toContain('odbijen');
    expect(el.querySelector('.note')?.textContent).toContain('po nazivu');
    expect(names()).toEqual(['Muzej', 'Zasavica']);
    expect(el.querySelector('.place__dist')).toBeNull();
  });

  it('klik na mesto ga javlja', async () => {
    await fixture.whenStable();
    let picked: Poi | undefined;
    fixture.componentInstance.picked.subscribe((p) => (picked = p));
    (el.querySelector('.place') as HTMLButtonElement).click();
    expect(picked?.id).toBe('blizu');
  });

  it('sačuvana mesta su na vrhu, u posebnom delu (FZ-14)', async () => {
    fixture.componentRef.setInput('origin', { lat: 44.9764, lng: 19.6123 });
    fixture.componentRef.setInput('favoriteIds', new Set(['daleko']));
    await fixture.whenStable();

    const groups = [...el.querySelectorAll('.group')].map((g) => g.textContent?.trim());
    expect(groups).toEqual(['Sačuvana', 'Ostala mesta']);
    expect(names()).toEqual(['Zasavica', 'Muzej']);
    expect(el.querySelectorAll('.place__laurel').length).toBe(1);
  });

  it('bez sačuvanih mesta lista nema naslove delova', async () => {
    await fixture.whenStable();
    expect(el.querySelector('.group')).toBeNull();
  });
});
