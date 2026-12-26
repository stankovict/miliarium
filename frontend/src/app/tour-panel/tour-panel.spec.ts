import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Poi, Tour } from '../models/content';
import { TourPanel } from './tour-panel';

describe('TourPanel', () => {
  let fixture: ComponentFixture<TourPanel>;
  let el: HTMLElement;

  const pois = [
    { id: 'a', name: { sr: 'Prva stanica', en: 'First' }, shortDescription: { sr: 'A', en: 'A' } },
    {
      id: 'b',
      name: { sr: 'Druga stanica', en: 'Second' },
      shortDescription: { sr: 'B', en: 'B' },
    },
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

  describe('obilazak (FZ-09)', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('selected', walk);
      fixture.detectChanges();
    });

    function walkTo(index: number): void {
      fixture.componentRef.setInput('stopIndex', index);
      fixture.detectChanges();
    }

    it('dugme „Kreni” počinje od prve stanice', () => {
      let step: number | undefined = -1;
      fixture.componentInstance.stepTo.subscribe((s) => (step = s));
      (el.querySelector('.start') as HTMLButtonElement).click();
      expect(step).toBe(0);
    });

    it('prikazuje trenutnu stanicu i koliko ih ima', () => {
      walkTo(0);
      expect(el.querySelector('.step')?.textContent?.trim()).toBe('Stanica 1 od 2');
      expect(el.querySelector('.current__name')?.textContent).toBe('Druga stanica');
    });

    it('na prvoj stanici je „prethodna” isključena, a „sledeća” vodi dalje', () => {
      walkTo(0);
      const [prev, next] = [...el.querySelectorAll('.nav .pill')] as HTMLButtonElement[];
      expect(prev.disabled).toBe(true);

      let step: number | undefined;
      fixture.componentInstance.stepTo.subscribe((s) => (step = s));
      next.click();
      expect(step).toBe(1);
    });

    it('na poslednjoj stanici umesto „sledeća” piše „završi turu”', () => {
      walkTo(1);
      const finish = el.querySelectorAll('.nav .pill')[1] as HTMLButtonElement;
      expect(finish.textContent?.trim()).toBe('završi turu');

      let step: number | undefined = 5;
      fixture.componentInstance.stepTo.subscribe((s) => (step = s));
      finish.click();
      expect(step).toBeUndefined();
    });
  });
});
