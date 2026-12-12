# Growth & SEO Backlog

Prioritized roadmap based on the 3-month Google Search Console export (`2026-09-11` to `2026-12-10`: `6,527` clicks, `160,446` impressions, `4.07%` average CTR, position `5.43`).

> **Completed in the current release:**
> - **Priority 1:** Root `<title>`, meta description, keywords, and `SoftwareApplication` JSON-LD aligned with `h1b wage level`, `oflc wage search`, `dol wage levels`, and `h1b wage level calculator` (`site/src/app/layout.tsx`).
> - **Priority 3:** Dedicated indexable `/employers` route (`site/src/app/employers/page.tsx`, added to `sitemap.ts`, `Navbar.tsx`, and `SiteFooter.tsx`) + on-page **Wage Level Calculator** result & national county distribution summary (`site/src/components/WageMap.tsx`).

---

## Priority 2: Programmatic State, Metro, and Top-SOC Landing Pages
* **Goal:** Capture existing Page-1/Page-2 geo & role search impressions (`h1b wage levels by state`, `california h1b wage levels`, `seattle h1b wage level`, `new york h1b wage level`, `texas h1b wage levels`, `h1b wage level 2/3/4 salary range`).
* **Implementation:**
  1. Add static App Router routes `/states/[state]` (50 states + DC) and `/soc/[code]` (top 50–100 sponsored SOC codes such as `15-1252`, `15-2051`, `17-2141`, `13-2011`).
  2. Read pre-computed thresholds from `site/public/jobs-2026-27/` at build time to render SSR HTML county/metro tables showing Level I–IV dollar ranges.
  3. Add deep links (`/?soc=...`) into the interactive map and register generated URLs in `site/src/app/sitemap.ts`.

---

## Priority 4: On-Page Level I–IV Explainer & Expanded FAQ
* **Goal:** Capture question-based queries (`"how to check wage level for h1b"`, `"what are the h1b wage levels"`, `"h1b lottery 2027 wage levels"`) and AI search fan-outs, and monitor `/faq` performance after adding `/faq` metadata + sitemap coverage.
* **Implementation:**
  1. Add a crawlable **"How H-1B Prevailing Wage Levels (I–IV) Work"** section on `site/src/app/page.tsx` below the employer search section, explaining Level I–IV percentiles, OEWS vs. LCA filings, and linking to `/faq` and `/employers`.
  2. Expand `site/src/lib/federalRegisterFaq.ts` with practical DOL OFLC lookup questions (e.g., finding SOC codes, comparing LCA filings vs. OEWS thresholds, and multi-location lowest-wage rules).

---

## Priority 5: Mobile & International Performance Optimization (India `2.09%` CTR / `45.7%` Mobile Clicks)
* **Goal:** Improve first-load speed on mobile (`2,980` clicks) and international networks (India: `7,403` impressions at pos `5.38`, `2.09%` CTR).
* **Implementation:**
  1. Convert `site/public/county-geometry-v2.geojson` (`2.1 MB`) to **TopoJSON** (typically `~350–500 KB`) and decode client-side via `topojson-client`.
  2. Defer loading map geometry until `#wage-map-section` enters or nears the viewport (`IntersectionObserver`) so initial mobile hydration isn't competing with geometry downloads.
  3. Review GSC country/query CTR after 2–3 weeks to refine copy clarity for international US H-1B applicants.
