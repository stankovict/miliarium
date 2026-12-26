import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { Category, Emperor, Poi, Tour } from '../models/content';

/**
 * Učitava sadržaj aplikacije iz JSON datoteka u folderu `public/data` (FZ-16).
 * Svaka datoteka se preuzima samo jednom; kasniji pozivi dobijaju sačuvan rezultat.
 */
@Injectable({ providedIn: 'root' })
export class ContentService {
  private readonly http = inject(HttpClient);

  private readonly categories$ = this.load<Category[]>('data/categories.json');
  private readonly pois$ = this.load<Poi[]>('data/pois.json');
  private readonly tours$ = this.load<Tour[]>('data/tours.json');
  private readonly emperors$ = this.load<Emperor[]>('data/emperors.json');

  /**
   * Vraća sve kategorije mesta.
   * Greška: ako datoteka ne postoji ili nije ispravan JSON, Observable javlja HttpErrorResponse.
   */
  getCategories(): Observable<Category[]> {
    return this.categories$;
  }

  /**
   * Vraća sva mesta (POI).
   * Greška: ako datoteka ne postoji ili nije ispravan JSON, Observable javlja HttpErrorResponse.
   */
  getPois(): Observable<Poi[]> {
    return this.pois$;
  }

  /**
   * Vraća sve ture.
   * Greška: ako datoteka ne postoji ili nije ispravan JSON, Observable javlja HttpErrorResponse.
   */
  getTours(): Observable<Tour[]> {
    return this.tours$;
  }

  /** Preuzima JSON datoteku i pamti rezultat, da se ne preuzima ponovo. */
  /**
   * Vraća careve čiji se novčići skupljaju na turama (FZ-18).
   * Greška: ako datoteka ne postoji ili nije ispravan JSON, Observable javlja HttpErrorResponse.
   */
  getEmperors(): Observable<Emperor[]> {
    return this.emperors$;
  }

  private load<T>(url: string): Observable<T> {
    return this.http.get<T>(url).pipe(shareReplay({ bufferSize: 1, refCount: false }));
  }
}
