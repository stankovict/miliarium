import { TestBed } from '@angular/core/testing';
import { SheetHandle } from './sheet-handle';

describe('SheetHandle', () => {
  it('dodir otvara i spušta list', async () => {
    const fixture = TestBed.createComponent(SheetHandle);
    await fixture.whenStable();
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.getAttribute('aria-expanded')).toBe('false');

    button.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.expanded()).toBe(true);
    expect(button.getAttribute('aria-label')).toBe('Smanji list');

    button.click();
    expect(fixture.componentInstance.expanded()).toBe(false);
  });

  it('povlačenje nagore otvara, a nadole spušta list', async () => {
    const fixture = TestBed.createComponent(SheetHandle);
    await fixture.whenStable();
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    const drag = (from: number, to: number) => {
      button.dispatchEvent(new PointerEvent('pointerdown', { clientY: from }));
      button.dispatchEvent(new PointerEvent('pointerup', { clientY: to }));
      button.click();
    };

    drag(400, 300);
    expect(fixture.componentInstance.expanded()).toBe(true);
    drag(300, 420);
    expect(fixture.componentInstance.expanded()).toBe(false);
  });
});
