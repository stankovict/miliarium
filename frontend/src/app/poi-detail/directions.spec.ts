import { directionsUrl } from './directions';

describe('directionsUrl', () => {
  it('pravi Google mape link sa odredištem u koordinatama', () => {
    expect(directionsUrl(44.9686, 19.6118)).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=44.9686,19.6118',
    );
  });
});
