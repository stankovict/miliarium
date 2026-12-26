import { Injectable, effect, signal } from '@angular/core';

/** Ključ pod kojim se omiljena mesta pamte na uređaju. */
export const KLJUC_OMILJENIH = 'miliarium.omiljena';

/** Čita sačuvane oznake mesta; ako ih nema ili su neispravne, vraća prazan spisak. */
function readStored(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KLJUC_OMILJENIH) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Omiljena mesta (FZ-14): oznake mesta koje je korisnik sačuvao lovorovim vencem.
 * Čuvaju se samo na uređaju (localStorage), nigde se ne šalju.
 */
@Injectable({ providedIn: 'root' })
export class FavoritesService {
  /** Oznake sačuvanih mesta. */
  readonly ids = signal<ReadonlySet<string>>(new Set(readStored()));

  constructor() {
    // Svaka promena se odmah pamti na uređaju
    effect(() => {
      const ids = [...this.ids()];
      try {
        localStorage.setItem(KLJUC_OMILJENIH, JSON.stringify(ids));
      } catch {
        // Bez memorije omiljena važe samo dok je stranica otvorena
      }
    });
  }

  /** Da li je mesto sačuvano. */
  has(poiId: string): boolean {
    return this.ids().has(poiId);
  }

  /** Čuva mesto ako nije sačuvano, a sklanja ga ako jeste. */
  toggle(poiId: string): void {
    const next = new Set(this.ids());
    if (!next.delete(poiId)) {
      next.add(poiId);
    }
    this.ids.set(next);
  }
}
