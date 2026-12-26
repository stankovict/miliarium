import { formatLatLng, toDms } from './coords';

describe('coords', () => {
  it('pretvara decimalni stepen u stepene, minute i sekunde', () => {
    expect(toDms(44.9764)).toBe('44°58′35″');
  });

  it('prenosi 60 sekundi u sledeći minut', () => {
    expect(toDms(19.99999)).toBe('20°00′00″');
  });

  it('formatira tačku sa oznakama strana sveta', () => {
    expect(formatLatLng(44.9764, 19.6123)).toBe('44°58′35″ SGŠ · 19°36′44″ IGD');
  });

  it('koristi južnu širinu i zapadnu dužinu za negativne vrednosti', () => {
    expect(formatLatLng(-1, -1)).toBe('1°00′00″ JGŠ · 1°00′00″ ZGD');
  });

  it('na engleskom piše N i E', () => {
    expect(formatLatLng(44.9764, 19.6123, 'en')).toBe('44°58′35″ N · 19°36′44″ E');
  });
});
