/**
 * Link koji otvara navigaciju do tačke u Google mapama (FZ-11).
 * Isti link radi na Androidu, iPhone-u i računaru: otvara aplikaciju ako je instalirana,
 * a inače sajt. Polazna tačka je trenutna lokacija korisnika; o tome odlučuju Google mape,
 * aplikacija Miliarium lokaciju nikome ne šalje.
 */
export function directionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}
