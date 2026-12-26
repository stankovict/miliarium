# Miliarium

*Miliarium Sirmiense* · version 1.0 “Probus”

An interactive tourist map of Sremska Mitrovica and ancient **Sirmium**, one of the capitals of the Roman Empire, drawn like a page from an old history atlas.

> **Na srpskom:** Miliarium je interaktivna turistička mapa Sremske Mitrovice i antičkog Sirmijuma, u stilu starog istorijskog atlasa. Mesta su prikazana kao rimski novčići, a aplikacija nudi pešačke ture i ture za vožnju, mesta u blizini, put do mesta i srpski i engleski jezik. Ime dolazi od latinske reči za miljokaz, kameni stub pored rimskog puta.

**Live:** [probusirmium.netlify.app](https://probusirmium.netlify.app) (best on a phone)

![Miliarium on a laptop and a phone](docs/screenshot.png)

## Features

- **Places as Roman coins.** Each category (history, culture, nature, food, stay, useful) has its own coin color and drawing. Labels avoid overlapping as you zoom.
- **Place cards.** Name, description, practical details (address, opening hours, ticket) and a **Directions** button that opens the route in Google Maps.
- **Search** places by name, with or without Serbian diacritics.
- **Map key** to show or hide categories.
- **Tours** on foot or by car or bike. A selected tour is drawn on the map with numbered stops; **Start** walks you through it stop by stop.
- **Nearby**: all places sorted by distance from you.
- **My location** on the map, only after you allow it. Your location is never sent or stored anywhere.
- **Serbian and English**, switchable instantly. The browser language picks the default and your choice is remembered.
- **Made for phones**: cards and lists slide up from the bottom, and the header folds away to show more map.
- **Accessible**: keyboard navigation, screen reader labels, focus handling and reduced motion support.

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | Angular 22 (standalone components, signals, zoneless) |
| Map | Leaflet 1.9 with OpenStreetMap tiles, used directly without a wrapper |
| Language | TypeScript |
| Tests | Vitest via `ng test` (147 tests) |
| Fonts | Fraunces (variable serif, SIL Open Font License) |
| Content | Static JSON files in `frontend/public/data` |
| Hosting | Netlify, deployed automatically from `main` |

## Running locally

You need Node.js 22 and npm.

```bash
git clone https://github.com/stankovict/miliarium.git
cd miliarium/frontend
npm install
npx ng serve
```

Then open http://localhost:4200.

| Command (from `frontend`) | What it does |
| --- | --- |
| `npx ng serve` | Development server with live reload |
| `npx ng test --watch=false` | Runs all unit tests once |
| `npx ng build` | Production build into `frontend/dist/probus/browser` |
| `npx prettier --write src` | Formats the code |

## Content

All places, categories and tours live in plain JSON files, so content can be added without touching the code:

| File | Contents |
| --- | --- |
| `frontend/public/data/categories.json` | Categories with name, color and icon |
| `frontend/public/data/pois.json` | Places: coordinates, texts in Serbian and English, details, images |
| `frontend/public/data/tours.json` | Tours: stops in order, duration, length, on foot or driving |

The places and tours in this version are **sample content**; real content is being added step by step.

## Project structure

```
frontend/src/app/
├── map-view/       the map, markers, tour route, user location
├── masthead/       header with title, search and buttons
├── poi-detail/     place card
├── tour-panel/     tour list and stop-by-stop walk
├── nearby-panel/   places sorted by distance
├── map-key/        category key
├── place-search/   search box
├── i18n/           Serbian and English texts
└── services/       loading JSON content
```

## Roadmap

- [ ] Works offline as an installable app (PWA)
- [ ] Coin collection: each tour is a set of coins of an emperor born in Sirmium, earned by visiting the stops
- [ ] Favourite places and shareable links to a place
- [ ] Real content: more places, verified coordinates, photos

## Credits

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
- Map library: [Leaflet](https://leafletjs.com)
- Font: [Fraunces](https://github.com/undercasetype/Fraunces) by Undercase Type, SIL Open Font License 1.1

## License

The code is released under the [MIT License](LICENSE). Place descriptions and images may have their own licenses, noted next to each image.
