import { Routes } from '@angular/router';

/**
 * Rute aplikacije. Mapa je uvek prikazana (app.html), pa rute ne prikazuju komponente,
 * nego samo kažu ruteru koje adrese su ispravne.
 */
export const routes: Routes = [
  // Link na mesto (FZ-15): `/mesto/carska-palata` otvara karton tog mesta (vidi MapView)
  { path: 'mesto/:id', children: [] },
];
