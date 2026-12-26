import { TestBed } from '@angular/core/testing';
import { FavoritesService, KLJUC_OMILJENIH } from './favorites.service';
import { laurelBadgeSvg, laurelLeaves } from './laurel';

describe('FavoritesService', () => {
  beforeEach(() => localStorage.removeItem(KLJUC_OMILJENIH));
  afterEach(() => localStorage.removeItem(KLJUC_OMILJENIH));

  it('čuva i sklanja mesto', () => {
    const favorites = TestBed.inject(FavoritesService);
    expect(favorites.has('palata')).toBe(false);
    favorites.toggle('palata');
    expect(favorites.has('palata')).toBe(true);
    favorites.toggle('palata');
    expect(favorites.has('palata')).toBe(false);
  });

  it('pamti omiljena mesta na uređaju', () => {
    const favorites = TestBed.inject(FavoritesService);
    favorites.toggle('muzej');
    TestBed.tick();
    expect(JSON.parse(localStorage.getItem(KLJUC_OMILJENIH) ?? '[]')).toEqual(['muzej']);
  });

  it('čita ranije sačuvana mesta, a neispravan zapis zanemaruje', () => {
    localStorage.setItem(KLJUC_OMILJENIH, '["muzej", 5]');
    expect(TestBed.inject(FavoritesService).has('muzej')).toBe(true);
  });
});

describe('lovorov venac', () => {
  it('ima dve grane sa istim brojem listova', () => {
    expect(laurelLeaves(12, 12, 8, 5).length).toBe(10);
  });

  it('venac za novčić je SVG sa granama i listovima', () => {
    const svg = laurelBadgeSvg();
    expect(svg).toContain('class="laurel-badge"');
    expect((svg.match(/<ellipse/g) ?? []).length).toBe(10);
  });
});
