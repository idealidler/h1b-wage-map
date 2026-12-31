# H-1B Wage Map & Intelligence Tool 🇺🇸

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)
![Status](https://img.shields.io/badge/Status-Production-green)

An interactive geospatial intelligence tool designed to help H-1B applicants understand wage levels and employer filing patterns. It combines official Department of Labor (DOL) wage data with a massive database of historical company filings.

**[🔴 Live Site](https://www.wagelevelh1b.com)**

![H-1B Wage Map Preview](site/public/og-image.png)

## 🧐 The Context (Wage-Level Selection)
The US Department of Homeland Security (DHS) is shifting the H-1B lottery from a random selection to a **Wage-Level Weighted Selection** (effective February 27, 2026 for the FY 2027 cap season). Each unique beneficiary receives weighted entries based on their OEWS wage level:
* **Level IV:** 4 entries (~61% estimated registration odds)
* **Level III:** 3 entries (~46% estimated registration odds)
* **Level II:** 2 entries (~30% estimated registration odds)
* **Level I:** 1 entry (~15% estimated registration odds)

Applicants currently have to guess which job titles or locations align with higher wage levels. This tool makes official Department of Labor thresholds and historical employer filings easy to inspect.

## ✨ Key Features

### 1. 🗺️ Interactive Wage Map
* **Real-time Wage Level Mapping:** Color-codes **3,145 U.S. county records** across **848 SOC codes** (Level IV through Level I) based on your occupation and target annual or hourly base salary.
* **Current & Est. Feb 2027 Modes:** Toggle between active DOL OFLC thresholds (`07/2026–06/2027`) and a parallel modeled **Est. Feb 2027** view aligned with the finalized percentile rule (FR Doc. 2026-25225).
* **County Comparison & National Distribution:** Inspect the national county tier distribution bar, pin up to **4 counties** side by side with an optional salary-range minimum to surface the limiting location, and export comparisons to CSV.
* **Smart Zoom & Threshold Popups:** Drill down from State to County and inspect exact Level I–IV dollar thresholds and next-tier pay deltas.
* **Shareable Benchmarks:** Syncs selected occupation, title, salary, state, county (`fips`), view mode, and pinned counties (`compare`) to URL query parameters.

### 2. 🏢 Employer Filing Database (LCA Search)
* **Historical Filings:** Search past certified H-1B LCA filings (FY 2022–2026 Q3) by company name and filter by job title to see which SOC codes employers actually used, alongside filing counts, years, and a yearly **Employer Trend Chart**.
* **One-Click Map Jump:** Select any employer's historical SOC mapping to open its county wage map immediately.

### 3. 📖 Guides & Programmatic Directories
* **`/wage-rule-2027`:** Breakdown of the finalized February 9, 2027 DOL wage percentile rule (FR Doc. 2026-25225).
* **`/wage-levels-explained`:** Explainer on OEWS wage levels I–IV, percentiles, and how thresholds work.
* **`/faq`:** Policy breakdown on the DHS weighted selection rule, OEWS wage level selection, salary ranges, multi-location rules, and compliance.
* **`/states`, `/soc`, and `/cities`:** Static SEO landing pages covering all 50 states + DC, top 50 sponsored SOC codes, and major metro areas.

---

## 🏗️ Technical Architecture

This project uses a high-performance **Serverless & Static** architecture to handle massive datasets without a backend database.

### ⚡ Performance Optimization: Static Sharding
Instead of querying a slow SQL database, the LCA dataset is pre-processed into static JSON shards.
* **Process:** Python ETL pipeline (`process_lca.py`) splits the data into chunks based on company prefixes (e.g., `db/GO.json` for Google).
* **Result:** **O(1) lookup time**. When a user types "Go", the app fetches only the relevant prefix shard, ensuring fast search results on mobile/edge networks.

### 🗺️ Client-Side Geospatial Merging
To render 3,100+ counties smoothly:
* **Pre-Computation:** Wage data is pre-calculated per SOC code in `site/public/jobs-2026-27/` (with parallel projected estimates in `site/public/jobs-2027-est/`) and validated by `data-pipeline/validate_data.py`.
* **Runtime:** The app lazily fetches compressed TopoJSON (`county-geometry-v3.topojson`, ~850 KB) via `IntersectionObserver` and decodes it with `topojson-client`, falling back locally to `county-geometry-v2.geojson` (~2.1 MB) if needed (and finally a remote backup). County wage thresholds attach once per occupation, and Mapbox GL expressions paint wage levels dynamically on the GPU.

### 🛠️ Tech Stack
* **Frontend:** Next.js 16 (App Router, Server + Client Components), TypeScript, Tailwind CSS
* **Maps:** Mapbox GL JS (`react-map-gl`), `@turf/bbox`, `topojson-client`
* **Data Pipeline:** Python (Pandas) for ETL, Static JSON Sharding
* **Infrastructure:** Cloudflare Workers Static Assets (`site/wrangler.jsonc`, deployed from `site/out/` via `npm run build:export`)

---

## 🚀 Getting Started

### Prerequisites
* Node.js 22.6+ (required for `npm test` TypeScript stripping)
* Mapbox API Token (Free tier)

### Installation

1.  **Clone the repository**
    ```bash
    git clone https://github.com/idealidler/h1b-wage-map.git
    cd h1b-wage-map/site
    ```

2.  **Install dependencies**
    ```bash
    npm install
    ```

3.  **Set up Environment Variables**
    Create an `.env.local` file inside `site/`:
    ```bash
    NEXT_PUBLIC_MAPBOX_TOKEN=pk.your_mapbox_token_here
    ```

4.  **Run the Data Pipeline (Optional)**
    If you want to re-process the raw DOL data:
    ```bash
    cd ../data-pipeline
    python3 clean_data.py    # Generates Wage Map JSONs in site/public/jobs-2026-27
    python3 process_lca.py   # Generates Company DB Shards in site/public/db
    python3 validate_data.py # Validates generated wage JSON integrity
    ```

5.  **Run the App**
    ```bash
    cd ../site
    npm run dev
    ```

6.  **Verify (Lint, Types, Tests, Build, Static Export)**
    ```bash
    npm run lint
    npx tsc --noEmit
    npm test
    npm run validate:data
    npm run build
    npm run build:export
    ```

## ⚖️ Data Sources & Disclaimer

**This tool is for informational purposes only and does not constitute legal advice.**

* **Wage Data:** Official U.S. Department of Labor OFLC ([FLAG Wage Search](https://flag.dol.gov/wage-data/wage-search)).
    * *Reference Dataset:* **OFLC data series 07/2026 - 06/2027** (plus modeled Est. Feb 2027 projections based on FR Doc. 2026-25225).
* **LCA Data:** OFLC Historical Disclosure Data (FY 2022 – 2026 Q3).
* **Data Updates:**
    * Wage Levels: Updated Annually (July).
    * Company Filings: Updated Quarterly.

## 👤 Author

**Akshay Jain**
* LinkedIn: [@akshayjain128](https://www.linkedin.com/in/akshayjain128/)
* GitHub: [@idealidler](https://github.com/idealidler)

---
*Built with ☕️ and 💻 to support the immigrant community.*