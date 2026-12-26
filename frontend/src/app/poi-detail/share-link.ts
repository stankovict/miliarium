/** Početak adrese koja otvara jedno mesto (FZ-15), npr. `/mesto/carska-palata`. */
export const PUTANJA_MESTA = '/mesto/';

/** Adresa koja otvara mesto, na istom sajtu na kom je korisnik (npr. Netlify ili localhost). */
export function placeUrl(origin: string, poiId: string): string {
  return `${origin}${PUTANJA_MESTA}${encodeURIComponent(poiId)}`;
}

/** Iz putanje adrese čita oznaku mesta (`/mesto/carska-palata` → `carska-palata`), ili `undefined`. */
export function poiIdFromPath(path: string): string | undefined {
  const match = /^\/mesto\/([^/?#]+)/.exec(path);
  return match ? decodeURIComponent(match[1]) : undefined;
}
