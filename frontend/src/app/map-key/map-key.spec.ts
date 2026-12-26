import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Category } from '../models/content';
import { KeyItem, MapKey } from './map-key';

describe('MapKey', () => {
  let fixture: ComponentFixture<MapKey>;
  let el: HTMLElement;

  const category = (id: string, name: string): Category => ({
    id,
    name: { sr: name, en: name },
    icon: 'columns',
    color: '#b4492b',
  });
  const items: KeyItem[] = [
    { category: category('istorija', 'Istorija'), count: 2 },
    { category: category('priroda', 'Priroda'), count: 1 },
  ];

  const render = async (hidden: string[] = [], open = true) => {
    fixture = TestBed.createComponent(MapKey);
    fixture.componentRef.setInput('items', items);
    fixture.componentRef.setInput('hiddenCategories', new Set(hidden));
    fixture.componentRef.setInput('open', open);
    await fixture.whenStable();
    el = fixture.nativeElement;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [MapKey] }).compileComponents();
  });

  it('prikazuje novčić, naziv i broj mesta za svaku kategoriju', async () => {
    await render();
    const rows = el.querySelectorAll('.legend__toggle');
    expect(rows.length).toBe(2);
    expect(rows[0].querySelector('app-coin-mark')).not.toBeNull();
    expect(rows[0].querySelector('.legend__name')?.textContent).toContain('Istorija');
    expect(rows[0].querySelector('.legend__count')?.textContent).toContain('2');
  });

  it('objašnjava antičke nazive na mapi', async () => {
    await render();
    expect(el.querySelector('.key__latin')?.textContent).toContain('antički naziv');
  });

  it('isključena kategorija ima aria-pressed="false" i pojavljuje se „Prikaži sve”', async () => {
    await render(['priroda']);
    const rows = el.querySelectorAll('.legend__toggle');
    expect(rows[1].getAttribute('aria-pressed')).toBe('false');
    expect(el.querySelector('.legend__reset')).not.toBeNull();
  });

  it('javlja klik na kategoriju i na „Prikaži sve”', async () => {
    await render(['priroda']);
    const events: string[] = [];
    fixture.componentInstance.toggleCategory.subscribe((id) => events.push(`toggle:${id}`));
    fixture.componentInstance.showAll.subscribe(() => events.push('showAll'));

    (el.querySelector('.legend__toggle') as HTMLButtonElement).click();
    (el.querySelector('.legend__reset') as HTMLButtonElement).click();

    expect(events).toEqual(['toggle:istorija', 'showAll']);
  });

  it('može biti zatvoren (telefon)', async () => {
    await render([], false);
    expect((el.querySelector('details') as HTMLDetailsElement).open).toBe(false);
  });
});
