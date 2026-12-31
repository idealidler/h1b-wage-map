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
- `npm run build`: production build (webpack, outputs `.next/`)
- `npm run build:export`: static export build (`NEXT_OUTPUT=export next build --webpack`, outputs `out/` for Cloudflare Workers Static Assets and copies `public/_headers` + `public/_redirects`)
- `npm run start`: serve production build
- `npm run clean`: remove `.next` cache/build output
- `npm run lint`: run ESLint
- `npm test`: run unit tests (`node --test`)
- `npm run validate:data`: validate generated OFLC wage files (`jobs-2026-27` and `jobs-2027-est`)

## Current Routes

- `/`: Hero page
  - wage map workspace & calculator summary (`src/components/WageWorkspace.tsx`) with Current (`2026–27`) / Est. Feb 2027 toggle, hourly/annual input, national distribution bar, and 4-county compare tray + CSV export
  - SOC by employer flow (embedded)
  - data sources section
- `/employers`: Dedicated H-1B employer LCA & SOC lookup page with employer yearly trend chart (`src/components/lca/EmployerTrendChart.tsx`)
- `/wage-rule-2027`: Guide to the February 9, 2027 DOL wage percentile rule (FR Doc. 2026-25225)
- `/wage-levels-explained`: Guide to OEWS prevailing wage levels I–IV
- `/faq`: FY 2027 & FY 2028 H-1B weighted selection FAQ
- `/states` & `/states/[state]`: Static state-level wage directory (50 states + DC)
- `/soc` & `/soc/[code]`: Static top 50 SOC code wage directory
- `/cities/[slug]`: Static metro-area wage landing pages
- `/find`: permanent 301 redirect to `/employers` (`public/_redirects` and `next.config.ts`)
- `/sitemap.xml`: statically generated from `src/app/sitemap.ts`
- `/robots.txt`: statically generated from `src/app/robots.ts`

## Core Components

- `src/components/WageWorkspace.tsx`: benchmark state, URL sync, hourly/annual toggle, and employer spotlight
- `src/components/WageMap.tsx`: map rendering, TopoJSON + GeoJSON fallback loading, county popup logic, mode toggle, and wage level UI
- `src/components/wage-map/CountyCompareTray.tsx`: pin up to 4 counties side by side, optional salary-range minimum, and CSV export
- `src/components/LcaSearch.tsx`: employer -> title -> SOC flow (FY 2022–2026 Q3 shards)
- `src/components/lca/EmployerTrendChart.tsx`: yearly filing count chart by employer/title
- `src/components/JobSearch.tsx`: SOC/job search input on hero page
- `src/components/Navbar.tsx`: top-level desktop & mobile navigation

## Data Sources in App

- `public/jobs-2026-27/*.json`: active county wage data by base SOC code
- `public/jobs-2027-est/*.json`: modeled Est. Feb 2027 projected county wage data
- `public/counties.json`: shared county metadata lookup (`tuple-v1` schema)
- `public/db/*.json`: employer title-to-SOC historical mapping shards (cache-busted via `?v=LCA_DATA_VERSION`)
- `public/soc_data.json` & `public/soc_search_index.json`: SOC reference used by occupation search
- `public/county-geometry-v3.topojson`: primary compressed U.S. county boundaries (~850 KB)
- `public/county-geometry-v2.geojson`: local GeoJSON fallback (~2.1 MB)
- `public/_headers` & `public/_redirects`: Cloudflare Workers Static Assets headers (including `Content-Security-Policy-Report-Only`) and redirects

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
    jobs-2027-est/
    db/
    counties.json
    county-geometry-v3.topojson
    county-geometry-v2.geojson
    soc_data.json
    soc_search_index.json
    _headers
    _redirects
```

## Deployment (Cloudflare Workers Static Assets)

- `wrangler.jsonc` serves `./out` with `html_handling: "drop-trailing-slash"` and `not_found_handling: "404-page"`.
- Always run `npm run build:export` before deploying so `out/` stays in sync with `src/` and `public/`.
- `next.config.ts` skips `headers()` / `redirects()` in export mode; keep `public/_headers` and `public/_redirects` aligned.

## Notes

- This repository intentionally uses `public/soc_data.json` as the canonical reference for occupation search.
- Generated files like `.next/`, `out/`, `.wrangler/`, `*.tsbuildinfo`, `AGENTS.md`, and `CLAUDE.md` should not be committed.
