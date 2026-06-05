# Blu-ray Finder

A fast, single-page web app for tracking down physical-media releases of films.
Search for any movie, pick the formats you care about (4K UHD, Steelbook,
Blu-ray, DVD), and the app generates direct search links across a handful of UK
disc retailers — then save the ones you want to a local wishlist.

## Features

- **Movie search** with type-ahead suggestions, powered by [TMDB](https://www.themoviedb.org/).
- **Rich film details** — poster, director, runtime, genres, rating and synopsis.
- **Cross-store search links** for each selected format across:
  - HMV
  - Amazon
  - Rarewaves
  - Zavvi
  - Arrow Films
- **Format filtering** — toggle 4K UHD, Steelbook, Blu-ray and DVD on or off.
- **"Open all" shortcuts** to launch every store for a given format at once.
- **Wishlist** — save films (with per-item format selection) to a list that
  persists in `localStorage`.
- **Ambient poster glow** — the background tints itself from the dominant
  colours of the current film's poster.
- **Customisable look** — light/dark theme and configurable primary/secondary
  fonts, all saved between sessions.

## Tech stack

- [Vite](https://vitejs.dev/) 6
- TypeScript (strict)
- [Tailwind CSS](https://tailwindcss.com/) 3
- No framework — plain DOM, ~1.3k lines in [`src/main.ts`](src/main.ts)

## Getting started

### Prerequisites

- Node.js 18+
- A free [TMDB API key](https://www.themoviedb.org/settings/api)

### Setup

```bash
# Install dependencies
npm install

# Configure your TMDB key
cp .env.example .env
# then edit .env and set VITE_TMDB_API_KEY
```

### Development

```bash
npm run dev
```

Vite serves the app on `http://localhost:5173` by default.

### Production build

```bash
npm run build    # type-checks with tsc, then builds to dist/
npm run preview  # serve the production build locally
```

## Configuration

| Variable             | Description                          |
| -------------------- | ------------------------------------ |
| `VITE_TMDB_API_KEY`  | Your TMDB API key (required).        |

The key is read at build time via Vite's `import.meta.env`, so a rebuild is
needed after changing it.

## Project structure

```
index.html          # App markup and Tailwind-styled UI
src/
  main.ts           # All app logic: search, store links, wishlist, theming
  style.css         # Global styles
  tokens.css        # Design tokens
public/fonts/        # Bundled Grillages typeface + web fonts
tailwind.config.js
```

## How it works

Searches and film metadata come from the TMDB API. The app never scrapes prices
or stock — instead it constructs each retailer's own search URL from the film
title and chosen format, so clicking through always lands on a live, up-to-date
results page on the store's site.

## Notes

- Store links target UK retailers.
- Movie data provided by TMDB. This product uses the TMDB API but is not
  endorsed or certified by TMDB.
