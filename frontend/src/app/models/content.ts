/**
 * Tipovi za sadržaj aplikacije (odeljak 6 specifikacije).
 * Sadržaj se čuva u JSON datotekama u folderu `public/data`.
 */

/** Tekst na oba jezika aplikacije. */
export interface LocalizedText {
  sr: string;
  en: string;
}

/** Kategorija mesta, npr. istorija ili priroda (6.1). */
export interface Category {
  /** Jedinstvena oznaka, npr. `istorija`. */
  id: string;
  name: LocalizedText;
  /** Naziv ikone markera. */
  icon: string;
  /** Boja markera, npr. `#8b5a2b`. */
  color: string;
}

/**
 * Vrsta slike: stvarna fotografija ili crtež. Rekonstrukcije i ilustracije se u kartonu
 * prikazuju odvojeno od fotografija i jasno su označene, da se ne pomešaju sa stvarnim izgledom.
 */
export type ImageKind = 'fotografija' | 'rekonstrukcija' | 'ilustracija';

/** Fotografija ili crtež mesta (6.3). */
export interface PoiImage {
  /** Putanja do datoteke, npr. `images/carska-palata.jpg`. */
  src: string;
  /** Alternativni tekst za pristupačnost. */
  alt: LocalizedText;
  author: string;
  /** Licenca, npr. `CC BY-SA 4.0`. */
  license: string;
  /** Godina nastanka, za prikaz „nekad i sad”. */
  year?: number;
  /** Vrsta slike; bez ovog polja slika se smatra fotografijom. */
  kind?: ImageKind;
}

/** Mesto na mapi (POI, 6.2). Polja sa `?` nisu obavezna. */
export interface Poi {
  /** Jedinstvena oznaka, npr. `carska-palata`. */
  id: string;
  name: LocalizedText;
  /** Oznaka kategorije iz `categories.json`. */
  categoryId: string;
  /** Geografska širina (WGS84). */
  lat: number;
  /** Geografska dužina (WGS84). */
  lng: number;
  /** Kratak opis za karticu, do 200 znakova. */
  shortDescription: LocalizedText;
  description?: LocalizedText;
  address?: string;
  openingHours?: LocalizedText;
  ticket?: LocalizedText;
  images?: PoiImage[];
  website?: string;
}

/** Način obilaska ture: pešice (šetnja po gradu) ili vožnjom (FZ-07). */
export type TourMode = 'walk' | 'drive';

/** Tematska tura: mesta redom obilaska (6.4). */
export interface Tour {
  /** Jedinstvena oznaka, npr. `rimski-sirmijum`. */
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  /** Pešice ili vožnjom. */
  mode: TourMode;
  /** Oznake mesta redom obilaska, najmanje dva. */
  poiIds: string[];
  /** Procenjeno trajanje u minutima. */
  durationMin: number;
  /** Dužina rute u kilometrima. */
  distanceKm: number;
  /** Linija rute kao GeoJSON LineString; bez nje se crtaju prave linije između tačaka. */
  route?: GeoJSON.LineString;
  /** Car kome je tura posvećena; stanice ture su tada zbirka njegovih novčića (FZ-18). */
  emperorId?: string;
}

/** Metal od kog je iskovan novčić u zbirci (FZ-18). */
export type CoinMetal = 'bronze' | 'silver' | 'gold';

/** Car rođen u Sirmijumu ili okolini, čiji se novčići skupljaju na turi (FZ-18). */
export interface Emperor {
  /** Jedinstvena oznaka, npr. `prob`. */
  id: string;
  name: LocalizedText;
  /** Godine vladavine, npr. `276–282`. */
  reign: string;
  /** Metal novčića stanica ove zbirke. */
  metal: CoinMetal;
  /** Natpis po obodu novčića, kao na pravom rimskom novcu, npr. `IMP C M AVR PROBVS AVG`. */
  legend: string;
  /** Slovo u sredini carskog zlatnika, npr. `P`. */
  initial: string;
}
