import { Injectable, effect, signal } from '@angular/core';
import { Tour } from '../models/content';

/** Ključ pod kojim se osvojeni novčići pamte na uređaju. */
export const KLJUC_RIZNICE = 'miliarium.riznica';

/** Oznaka jednog novčića: tura i stanica (isto mesto na dve ture daje dva novčića). */
export function coinKey(tourId: string, poiId: string): string {
  return `${tourId}:${poiId}`;
}

/** Čita osvojene novčiće; ako ih nema ili je zapis neispravan, vraća prazan spisak. */
function readStored(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KLJUC_RIZNICE) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((k): k is string => typeof k === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Riznica (FZ-19): novčići koje je korisnik osvojio na stanicama tura.
 * Čuvaju se samo na uređaju, kao i omiljena mesta.
 */
@Injectable({ providedIn: 'root' })
export class TreasuryService {
  /** Oznake osvojenih novčića, redom kojim su osvojeni. */
  readonly earned = signal<readonly string[]>(readStored());

  constructor() {
    effect(() => {
      const keys = this.earned();
      try {
        localStorage.setItem(KLJUC_RIZNICE, JSON.stringify(keys));
      } catch {
        // Bez memorije novčići važe samo dok je stranica otvorena
      }
    });
  }

  /** Da li je novčić stanice osvojen. */
  has(tourId: string, poiId: string): boolean {
    return this.earned().includes(coinKey(tourId, poiId));
  }

  /** Osvaja novčić; vraća `true` ako je novčić nov, a `false` ako je već bio u riznici. */
  earn(tourId: string, poiId: string): boolean {
    const key = coinKey(tourId, poiId);
    if (this.earned().includes(key)) {
      return false;
    }
    this.earned.set([...this.earned(), key]);
    return true;
  }

  /** Koliko je novčića ture osvojeno. */
  countFor(tour: Tour): number {
    return tour.poiIds.filter((id) => this.has(tour.id, id)).length;
  }

  /** Da li su osvojeni svi novčići ture (tada pripada i carski zlatnik). */
  isComplete(tour: Tour): boolean {
    return tour.poiIds.length > 0 && this.countFor(tour) === tour.poiIds.length;
  }
}
