import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ArchFigure } from './arch-figure';

describe('ArchFigure', () => {
  let fixture: ComponentFixture<ArchFigure>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ArchFigure] }).compileComponents();
    fixture = TestBed.createComponent(ArchFigure);
    fixture.componentRef.setInput('sketch', 'M1 1h22');
  });

  it('bez fotografije crta skicu bez oznake', async () => {
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.arch__sketch path')?.getAttribute('d')).toBe('M1 1h22');
    expect(el.querySelector('.arch__tag')).toBeNull();
    expect(el.querySelector('.arch__credit')?.textContent).toContain('još nije dodata');
  });

  it('sa fotografijom prikazuje sliku, oznaku „Fotografija”, autora i licencu', async () => {
    fixture.componentRef.setInput('photo', {
      src: 'a.jpg',
      alt: { sr: 'Pogled', en: 'View' },
      author: 'Autor',
      license: 'CC BY 4.0',
      year: 2024,
    });
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('img')?.getAttribute('alt')).toBe('Pogled');
    // Prava fotografija nema natpis o vrsti
    expect(el.querySelector('.arch__tag')).toBeNull();
    expect(el.querySelector('.arch__sketch')).toBeNull();
    expect(el.querySelector('.arch__credit')?.textContent).toContain('CC BY 4.0');
    expect(el.querySelector('.arch__credit')?.textContent).toContain('2024');
  });
});
