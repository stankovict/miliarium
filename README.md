# Probus

Turistička mapa Sremske Mitrovice: interaktivna veb aplikacija (PWA) sa znamenitostima, kulturnim i prirodnim lokalitetima i tematskim pešačkim turama, na srpskom i engleskom jeziku.

Ime nosi po rimskom caru Probu, rođenom u Sirmijumu.

## Struktura

```
probus/
├── frontend/   Angular aplikacija (PWA)
└── README.md
```

## Tehnologije

- Angular i TypeScript
- Leaflet + OpenStreetMap podloge
- Podaci u JSON datotekama
- Hosting: GitHub Pages ili Netlify

## Pokretanje

Iz foldera `frontend`:

```bash
npm install
npm start
```

Aplikacija je zatim dostupna na `http://localhost:4200`.

## Git

- `main` – stabilna verzija
- `develop` – razvojna grana, svi PR-ovi idu ovde
- grane taskova: `feature/<oznaka>-opis`, `fix/...`, `chore/...`
- commitovi po Conventional Commits: `feat: opis (FZ-01)`
