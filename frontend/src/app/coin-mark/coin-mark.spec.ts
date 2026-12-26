import { TestBed } from '@angular/core/testing';
import { DRAWINGS, FALLBACK_COLOR } from '../map-view/poi-icon';
import { CoinMark } from './coin-mark';

describe('CoinMark', () => {
  it('crta novčić u boji kategorije sa njenim crtežom', async () => {
    const fixture = TestBed.createComponent(CoinMark);
    fixture.componentRef.setInput('category', {
      id: 'priroda',
      name: { sr: 'Priroda', en: 'Nature' },
      icon: 'tree',
      color: '#3f7f6f',
    });
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('stop[offset="0.55"]')?.getAttribute('stop-color')).toBe('#3f7f6f');
    expect(el.querySelector('path')?.getAttribute('d')).toBe(DRAWINGS['tree']);
  });

  it('svaki novčić ima svoj id prelaza boje', async () => {
    const a = TestBed.createComponent(CoinMark);
    const b = TestBed.createComponent(CoinMark);
    await a.whenStable();
    await b.whenStable();
    const idOf = (f: typeof a) =>
      (f.nativeElement as HTMLElement).querySelector('radialGradient')?.getAttribute('id');
    expect(idOf(a)).not.toBe(idOf(b));
  });

  it('bez kategorije crta kamen sa slovom „i”', async () => {
    const fixture = TestBed.createComponent(CoinMark);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('stop[offset="0.55"]')?.getAttribute('stop-color')).toBe(
      FALLBACK_COLOR,
    );
    expect(el.querySelector('path')?.getAttribute('d')).toBe(DRAWINGS['info']);
  });
});
