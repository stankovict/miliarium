import { Poi, Tour } from '../models/content';
import { createRouteLayer, routePoints, setStopBadge } from './tour-route';

describe('tour-route', () => {
  const pois = [
    { id: 'a', lat: 44.1, lng: 19.1 },
    { id: 'b', lat: 44.2, lng: 19.2 },
  ] as Poi[];

  it('bez linije rute spaja stanice redom', () => {
    const tour = { poiIds: ['b', 'a'] } as Tour;
    expect(routePoints(tour, pois)).toEqual([
      [44.2, 19.2],
      [44.1, 19.1],
    ]);
  });

  it('preskače stanice koje ne postoje', () => {
    const tour = { poiIds: ['a', 'nema', 'b'] } as Tour;
    expect(routePoints(tour, pois).length).toBe(2);
  });

  it('koristi liniju rute i okreće GeoJSON redosled (dužina, širina)', () => {
    const tour = {
      poiIds: ['a', 'b'],
      route: {
        type: 'LineString',
        coordinates: [
          [19.1, 44.1],
          [19.15, 44.12],
          [19.2, 44.2],
        ],
      },
    } as Tour;
    expect(routePoints(tour, pois)[1]).toEqual([44.12, 19.15]);
  });

  it('linija ima svetli obod i punu liniju preko njega', () => {
    const layer = createRouteLayer([
      [44.1, 19.1],
      [44.2, 19.2],
    ]);
    expect(layer.getLayers().length).toBe(2);
  });

  it('dodaje i sklanja značku sa rednim brojem', () => {
    const el = document.createElement('div');
    el.innerHTML = '<span class="coin"></span>';

    setStopBadge(el, 2);
    expect(el.querySelector('.stop-badge')?.textContent).toBe('2');
    expect(el.classList.contains('in-tour')).toBe(true);

    setStopBadge(el, undefined);
    expect(el.querySelector('.stop-badge')).toBeNull();
    expect(el.classList.contains('in-tour')).toBe(false);
  });
});
