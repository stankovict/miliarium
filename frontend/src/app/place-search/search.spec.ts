import { Poi } from '../models/content';
import { normalize, searchPois } from './search';

const poi = (id: string, name: string): Poi => ({
  id,
  name: { sr: name, en: name },
  categoryId: 'istorija',
  lat: 0,
  lng: 0,
  shortDescription: { sr: '', en: '' },
});

const pois = [
  poi('muzej', 'Muzej Srema'),
  poi('palata', 'Carska palata'),
  poi('zasavica', 'Specijalni rezervat prirode Zasavica'),
  poi('djurdjevo', 'Đurđevdanski park'),
];

describe('normalize', () => {
  it('uklanja kvačice i velika slova', () => {
    expect(normalize('  Čačak ŠUMA Žeželj Đurđevo ')).toBe('cacak suma zezelj durdevo');
  });
});

describe('searchPois', () => {
  const ids = (q: string) => searchPois(pois, q).map((p) => p.id);

  it('nalazi mesto po delu naziva', () => {
    expect(ids('palat')).toEqual(['palata']);
  });

  it('ne razlikuje velika i mala slova', () => {
    expect(ids('MUZEJ')).toEqual(['muzej']);
  });

  it('ne razlikuje slova sa kvačicama', () => {
    expect(ids('durdev')).toEqual(['djurdjevo']);
    expect(ids('ĐURĐ')).toEqual(['djurdjevo']);
  });

  it('nalazi tekst i u sredini naziva', () => {
    expect(ids('zasav')).toEqual(['zasavica']);
  });

  it('prvo vraća mesta čiji naziv počinje upitom', () => {
    // Svi nazivi sadrže „s”, ali samo „Specijalni rezervat...” njime počinje
    expect(ids('s')[0]).toBe('zasavica');
  });

  it('prazan upit ne vraća ništa', () => {
    expect(ids('   ')).toEqual([]);
  });

  it('vraća prazan niz kada nema poklapanja', () => {
    expect(ids('beograd')).toEqual([]);
  });

  it('na engleskom traži u engleskom nazivu', () => {
    const palace = {
      id: 'p',
      name: { sr: 'Carska palata', en: 'Imperial Palace' },
    } as Poi;
    expect(searchPois([palace], 'imperial', 'en')).toEqual([palace]);
    expect(searchPois([palace], 'imperial', 'sr')).toEqual([]);
  });
});
