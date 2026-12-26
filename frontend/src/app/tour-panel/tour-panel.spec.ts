import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Poi, Tour } from '../models/content';
import { TourPanel } from './tour-panel';

describe('TourPanel', () => {
  let fixture: ComponentFixture<TourPanel>;
  let el: HTMLElement;

  const pois = [
    { id: 'a', name: { sr: 'Prva stanica', en: 'First' } },
    { id: 'b', name: { sr: 'Druga stanica', en: 'Second' } },
  ] as Poi[];

  const walk: Tour = {
    id: 'setnja',
    name: { sr: 'Šetnja', en: 'Walk' },
    description: { sr: 'Opis šetnje', en: 'Walk description' },
    mode: 'walk',
    poiIds: ['b', 'a', 'nepostojeca'],
    durationMin: 90,
    distanceKm: 2.5,
  };
  const drive: Tour = { ...walk, id: 'voznja', name: { sr: 'Vožnja', en: 'Drive' }, mode: 'drive' };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [TourPanel] }).compileComponents();
    fixture = TestBed.createComponent(TourPanel);
    fixture.componentRef.setInput('tours', [drive, walk]);
    fixture.componentRef.setInput('pois', pois);
    fixture.detectChanges();
    el = fixture.nativeElement;
  });

  it('deli ture na pešačke i za vožnju, pešačke prve', () => {
    const groups = [...el.querySelectorAll('.group')].map((g) => g.textContent?.trim());
    expect(groups).toEqual(['Pešice', 'Vožnjom']);
  });

  it('uz turu piše trajanje, dužinu i broj stanica', () => {
    expect(el.querySelector('.tour__meta')?.textContent).toBe('1 h 30 min · 2,5 km · 3 stanice');
  });

  it('klik na turu javlja izabranu turu', () => {
    let picked: Tour | undefined;
    fixture.componentInstance.selectTour.subscribe((t) => (picked = t));
    (el.querySelector('.tour') as HTMLButtonElement).click();
    expect(picked?.id).toBe('setnja');
  });

  it('izabrana tura prikazuje stanice redom, bez nepostojećih', () => {
    fixture.componentRef.setInput('selected', walk);
    fixture.detectChanges();

    const stops = [...el.querySelectorAll('.stop')].map((s) => s.textContent?.trim());
    expect(stops).toEqual(['1 Druga stanica', '2 Prva stanica']);
    expect(el.querySelector('.title')?.textContent).toBe('Šetnja');
  });

  it('bez tura piše da ture još nisu dodate', () => {
    fixture.componentRef.setInput('tours', []);
    fixture.detectChanges();
    expect(el.textContent).toContain('Ture još nisu dodate.');
  });
});
