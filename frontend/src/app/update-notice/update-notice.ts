import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';
import { LanguageService } from '../i18n/language.service';

/**
 * Poruka „Dostupna je nova verzija aplikacije” (FZ-12).
 * Service worker preuzme novu verziju u pozadini; kad je spremna, ova poruka nudi
 * da se aplikacija osveži. Nova verzija se proverava i kad se korisnik vrati u aplikaciju.
 * Dok se aplikacija razvija (ng serve), service worker je isključen, pa se poruka ne pojavljuje.
 */
@Component({
  selector: 'app-update-notice',
  styleUrl: './update-notice.scss',
  templateUrl: './update-notice.html',
})
export class UpdateNotice {
  /** Jezik interfejsa (FZ-10). */
  protected readonly i18n = inject(LanguageService);

  /** Da li je nova verzija spremna (ili stara više ne može da radi, pa treba osvežiti). */
  protected readonly ready = signal(false);

  private readonly updates = inject(SwUpdate, { optional: true });

  constructor() {
    const updates = this.updates;
    if (!updates?.isEnabled) {
      return;
    }
    const destroyRef = inject(DestroyRef);
    updates.versionUpdates
      .pipe(
        filter((event) => event.type === 'VERSION_READY'),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe(() => this.ready.set(true));
    updates.unrecoverable
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe(() => this.ready.set(true));

    // Kada se korisnik vrati u aplikaciju (npr. sa drugog taba), proveri ima li nove verzije
    const check = () => {
      if (document.visibilityState === 'visible') {
        updates.checkForUpdate().catch(() => undefined);
      }
    };
    document.addEventListener('visibilitychange', check);
    destroyRef.onDestroy(() => document.removeEventListener('visibilitychange', check));
  }

  /** Učitava novu verziju aplikacije. */
  protected reload(): void {
    document.location.reload();
  }
}
