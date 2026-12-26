# Miliarium

_Miliarium Sirmiense_ · version 1.1 “Probus”

An interactive tourist map of Sremska Mitrovica and ancient **Sirmium**, one of the capitals of the Roman Empire, drawn like a page from an old history atlas.

> **Na srpskom:** Miliarium je interaktivna turistička mapa Sremske Mitrovice i antičkog Sirmijuma, u stilu starog istorijskog atlasa. Mesta su prikazana kao rimski novčići, a aplikacija nudi pešačke ture i ture za vožnju u kojima se skupljaju novčići careva rođenih u Sirmijumu, mesta u blizini, omiljena mesta, put do mesta, deljenje linka, rad bez interneta i srpski i engleski jezik. Ime dolazi od latinske reči za miljokaz, kameni stub pored rimskog puta.

**Live:** [probusirmium.netlify.app](https://probusirmium.netlify.app) (best on a phone)

![Miliarium on a laptop and a phone](docs/screenshot.png)

## Features

- **Places as Roman coins.** Each category (history, culture, nature, food, stay, useful) has its own coin color and drawing. Labels avoid overlapping as you zoom.
- **Place cards.** Name, description, practical details (address, opening hours, ticket) and a **Directions** button that opens the route in Google Maps.
- **Search** places by name, with or without Serbian diacritics.
- **Map key** to show or hide categories.
- **Tours** on foot or by car or bike. A selected tour is drawn on the map with numbered stops; **Start** walks you through it stop by stop.
- **Coin collection.** Each tour belongs to an emperor born in Sirmium (Decius, Aurelian, Probus, Maximian, Gratian). Standing within 50 m of a stop strikes that stop's coin; a complete tour earns the emperor's gold coin. Your collection is kept in the **Treasury**.
- **Favourites**: save places with a laurel wreath; saved places are marked on the map and listed first in Nearby.
- **Shareable links**: every place has its own address (`/mesto/...`), and **Share** sends or copies it.
- **Nearby**: all places sorted by distance from you.
- **My location** on the map, only after you allow it. Your location is never sent or stored anywhere.
- **Serbian and English**, switchable instantly. The browser language picks the default and your choice is remembered.
- **Made for phones**: cards and lists open as low sheets with a handle to pull them up, the header folds away while a sheet is open, and a walk shrinks to a narrow strip so the map stays visible.
- **Works offline** and installs as an app (PWA): once visited, the app, content and recently viewed map tiles are available without internet.
- **Accessible**: keyboard navigation, screen reader labels, focus handling and reduced motion support.

## Tech stack

| Area      | Choice                                                                |
| --------- | --------------------------------------------------------------------- |
| Framework | Angular 22 (standalone components, signals, zoneless)                 |
| Map       | Leaflet 1.9 with OpenStreetMap tiles, used directly without a wrapper |
| Language  | TypeScript                                                            |
| Tests     | Vitest via `ng test` (182 tests)                                      |
| Fonts     | Fraunces (variable serif, SIL Open Font License)                      |
| Offline   | Angular service worker                                                |
| Content   | Static JSON files in `frontend/public/data`                           |
| Hosting   | Netlify, deployed automatically from `main`                           |

## Running locally

You need Node.js 22 and npm.

```bash
git clone https://github.com/stankovict/miliarium.git
cd miliarium/frontend
npm install
npx ng serve
```

Then open http://localhost:4200.

| Command (from `frontend`)   | What it does                                         |
| --------------------------- | ---------------------------------------------------- |
| `npx ng serve`              | Development server with live reload                  |
| `npx ng test --watch=false` | Runs all unit tests once                             |
| `npx ng build`              | Production build into `frontend/dist/probus/browser` |
| `npx prettier --write src`  | Formats the code                                     |

## Content

All places, categories and tours live in plain JSON files, so content can be added without touching the code:

| File                                   | Contents                                                                                        |
| -------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `frontend/public/data/categories.json` | Categories with name, color and icon                                                            |
| `frontend/public/data/pois.json`       | Places: coordinates, texts in Serbian and English, details, images                              |
| `frontend/public/data/tours.json`      | Tours: stops in order, duration, length, on foot or driving, emperor                            |
| `frontend/public/data/emperors.json`   | Emperors born in Sirmium: name, reign, coin metal and legend                                    |
| `docs/katalog-mesta.json`              | Research catalog: sources, notes and verified coordinates for every place (not read by the app) |

The map has 22 researched places and 7 tours: one for each of the five emperors and two walks through the town. Photos are being added step by step.

## Project structure

```
frontend/src/app/
├── map-view/       the map, markers, tour route, user location
├── masthead/       header with title, search and buttons
├── poi-detail/     place card
├── tour-panel/     tour list and stop-by-stop walk
├── nearby-panel/   places sorted by distance
├── sheet-handle/   handle for pulling sheets up on a phone
├── treasury/       coin drawings, collection and the Treasury album
├── favorites/      saved places and the laurel wreath
├── map-key/        category key
├── place-search/   search box
├── update-notice/  "new version available" message
├── i18n/           Serbian and English texts
├── models/         content types
└── services/       loading JSON content
```

## Roadmap

- [x] Works offline as an installable app (PWA)
- [x] Coin collection: each tour is a set of coins of an emperor born in Sirmium, earned by visiting the stops
- [x] Favourite places and shareable links to a place
- [x] Less cluttered phone layout
- [ ] Then and now: old and new photos of the same place
- [ ] Real content: more places, verified coordinates, photos
- [ ] Tours for all five emperors

## Credits

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
- Map library: [Leaflet](https://leafletjs.com)
- Font: [Fraunces](https://github.com/undercasetype/Fraunces) by Undercase Type, SIL Open Font License 1.1

## License

The code is released under the [MIT License](LICENSE). Place descriptions and images may have their own licenses, noted next to each image.
