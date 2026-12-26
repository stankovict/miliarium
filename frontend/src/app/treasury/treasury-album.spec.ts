import { TestBed } from '@angular/core/testing';
import { Emperor, Poi, Tour } from '../models/content';
import { Treasury } from './treasury';
import { KLJUC_RIZNICE, TreasuryService } from './treasury.service';

describe('Treasury (album)', () => {
  const emperors = [
    {
      id: 'prob',
      name: { sr: 'Prob', en: 'Probus' },
      reign: '276–282',
      metal: 'bronze',
      legend: 'IMP PROBVS AVG',
      initial: 'P',
    },
    {
      id: 'decije',
      name: { sr: 'Decije', en: 'Decius' },
      reign: '249–251',
      metal: 'silver',
      legend: 'IMP DECIVS AVG',
      initial: 'D',
    },
  ] as Emperor[];
  const tours = [{ id: 't', poiIds: ['a', 'b'], emperorId: 'prob' }] as Tour[];
  const pois = [
    { id: 'a', name: { sr: 'Palata', en: 'Palace' } },
    { id: 'b', name: { sr: 'Muzej', en: 'Museum' } },
  ] as Poi[];

  async function render(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(Treasury);
    fixture.componentRef.setInput('tours', tours);
    fixture.componentRef.setInput('pois', pois);
    fixture.componentRef.setInput('emperors', emperors);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  beforeEach(async () => {
    localStorage.removeItem(KLJUC_RIZNICE);
    await TestBed.configureTestingModule({ imports: [Treasury] }).compileComponents();
  });
  afterEach(() => localStorage.removeItem(KLJUC_RIZNICE));

  it('pokazuje napredak zbirke i koliko stanica fali do zlatnika', async () => {
    TestBed.inject(TreasuryService).earn('t', 'a');
    const el = await render();
    const notes = [...el.querySelectorAll('.coll__note')].map((n) => n.textContent?.trim());
    expect(notes[0]).toBe('1 od 2 · još 1 stanica do zlatnika');
    expect(el.querySelector('.coll__gold')?.classList.contains('is-won')).toBe(false);
  });

  it('kompletna zbirka dobija zlatnik', async () => {
    const treasury = TestBed.inject(TreasuryService);
    treasury.earn('t', 'a');
    treasury.earn('t', 'b');
    const el = await render();
    expect(el.querySelector('.coll__note')?.textContent?.trim()).toBe('Zbirka je kompletna');
    expect(el.querySelector('.coll__gold')?.classList.contains('is-won')).toBe(true);
  });

  it('car bez ture ima prazne otiske i napomenu', async () => {
    const el = await render();
    const second = el.querySelectorAll('.coll')[1] as HTMLElement;
    expect(second.textContent).toContain('Tura još nije dodata');
    expect(second.querySelectorAll('.roman-coin--empty').length).toBe(4);
  });
});
