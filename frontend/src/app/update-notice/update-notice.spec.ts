import { TestBed } from '@angular/core/testing';
import { SwUpdate, VersionEvent } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { UpdateNotice } from './update-notice';

describe('UpdateNotice', () => {
  it('bez service workera ne prikazuje ništa', async () => {
    await TestBed.configureTestingModule({ imports: [UpdateNotice] }).compileComponents();
    const fixture = TestBed.createComponent(UpdateNotice);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.update')).toBeNull();
  });

  it('kada je nova verzija spremna, nudi osvežavanje', async () => {
    const versionUpdates = new Subject<VersionEvent>();
    await TestBed.configureTestingModule({
      imports: [UpdateNotice],
      providers: [
        {
          provide: SwUpdate,
          useValue: {
            isEnabled: true,
            versionUpdates,
            unrecoverable: new Subject(),
            checkForUpdate: () => Promise.resolve(false),
          },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(UpdateNotice);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.update')).toBeNull();

    versionUpdates.next({ type: 'VERSION_DETECTED', version: { hash: 'b' } });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.update')).toBeNull();

    versionUpdates.next({
      type: 'VERSION_READY',
      currentVersion: { hash: 'a' },
      latestVersion: { hash: 'b' },
    });
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.update p')?.textContent).toBe('Dostupna je nova verzija aplikacije.');
    expect(el.querySelector('.update button')?.textContent).toBe('osveži');
  });
});
