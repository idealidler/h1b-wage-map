# H1B GeoWage (site)

Next.js App Router frontend for:
- county-level H-1B prevailing wage visualization
- SOC discovery via historical employer LCA mappings
- occupation and SOC code search

## Quick Start

```bash
cd site
npm install
npm run clean
npm run dev
```

Open `http://localhost:3000`.

## Scripts

- `npm run dev`: local dev server (webpack; stable default)
- `npm run dev:turbo`: local dev server with Turbopack
- `npm run build`: production build (webpack)
- `npm run start`: serve production build
- `npm run clean`: remove `.next` cache/build output
- `npm run lint`: run ESLint
- `npm test`: run unit tests (`node --test`)
- `npm run validate:data`: validate generated OFLC wage files

## Current Routes

- `/`: Hero page
  - wage map workspace & calculator summary (`src/components/WageWorkspace.tsx`)
  - SOC by employer flow (embedded)
  - data sources section
- `/employers`: Dedicated H-1B employer LCA & SOC lookup page
- `/faq`: FY 2027 H-1B weighted selection FAQ
- `/find`: permanent redirect to `/#find-soc-employer`
- `/sitemap.xml`: generated from `src/app/sitemap.ts`

## Core Components

- `src/components/WageWorkspace.tsx`: benchmark state, URL sync, and employer spotlight
- `src/components/WageMap.tsx`: map rendering, county popup logic, wage level UI
- `src/components/LcaSearch.tsx`: employer -> title -> SOC flow
- `src/components/JobSearch.tsx`: SOC/job search input on hero page
- `src/components/Navbar.tsx`: top-level desktop & mobile navigation

## Data Sources in App

- `public/jobs-2026-27/*.json`: county wage data by base SOC code
- `public/db/*.json`: employer title-to-SOC historical mapping shards
- `public/soc_data.json`: SOC reference used by the occupation search
- `public/county-geometry-v2.geojson`: simplified U.S. county boundaries

## Project Layout

```text
site/
  src/
    app/
      page.tsx           # Server shell + hero + data sources
      layout.tsx
      error.tsx
      not-found.tsx
      faq/
        layout.tsx
        page.tsx
      globals.css
    components/
      WageWorkspace.tsx
      WageMap.tsx
      LcaSearch.tsx
      JobSearch.tsx
      Navbar.tsx
    lib/
      soc.ts
      federalRegisterFaq.ts
      hooks/
        useDebounce.ts
  public/
    jobs-2026-27/
    db/
    county-geometry-v2.geojson
    soc_data.json
```

## Notes

- This repository intentionally uses `public/soc_data.json` as the canonical reference for occupation search.
- Generated files like `.next/` and `*.tsbuildinfo` should not be committed.
