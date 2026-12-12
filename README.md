# H-1B Wage Map & Intelligence Tool 🇺🇸

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)
![Status](https://img.shields.io/badge/Status-Production-green)

An interactive geospatial intelligence tool designed to help H-1B applicants understand wage levels and employer filing patterns. It combines official Department of Labor (DOL) wage data with a massive database of historical company filings.

**[🔴 Live Site](https://www.wagelevelh1b.com)**

<img width="2880" height="1800" alt="App Screenshot" src="https://github.com/user-attachments/assets/0e49c694-55f2-467c-900c-65150a77a682" />

## 🧐 The Context (Wage-Level Selection)
The US Department of Homeland Security (DHS) is shifting the H-1B lottery from a random selection to a **Wage-Level Weighted Selection**.
* **Level 4 (Senior)** roles will have significantly higher odds (+107%).
* **Level 1 (Entry)** roles will have significantly lower odds (-48%).

Applicants currently have to blindly guess which job titles or locations yield the best odds. This tool solves that opacity.

## ✨ Key Features

### 1. 🗺️ Interactive Wage Map
* **Real-time Odds Calculation:** Visualizes "Safety Levels" (Green/Safe vs. Red/Risky) across 3,200+ US counties.
* **Smart Zoom:** Instantly drill down from State to County level.
* **Hybrid/Remote Logic:** Built-in compliance alerts for "Lowest Wage Rule" scenarios.

### 2. 🏢 Employer Filing Database (LCA Search)
* **Historical Data:** Search past H-1B LCA filings (FY 2022–2026) to see exactly what SOC codes companies like Google, Amazon, or Tesla actually use.
* **O*NET Mapping:** Automatically links internal job titles (e.g., "BI Analyst") to official government SOC codes.

### 3. 📖 FY 2027 Weighted Selection FAQ (`/faq`)
* **Policy Breakdown:** Clear answers on the DHS weighted selection rule, OEWS wage level selection, salary ranges, multi-location rules, and compliance requirements.

---

## 🏗️ Technical Architecture

This project uses a high-performance **Serverless & Static** architecture to handle massive datasets without a backend database.

### ⚡ Performance Optimization: Static Sharding
Instead of querying a slow SQL database, the LCA dataset is pre-processed into static JSON shards.
* **Process:** Python ETL pipeline (`process_lca.py`) splits the data into chunks based on company prefixes (e.g., `db/GO.json` for Google).
* **Result:** **O(1) lookup time**. When a user types "Go", the app fetches only the relevant prefix shard, ensuring fast search results on mobile/edge networks.

### 🗺️ Client-Side Geospatial Merging
To render 3,100+ counties smoothly:
* **Pre-Computation:** Wage data is pre-calculated per SOC code in `site/public/jobs-2026-27/` and validated by `data-pipeline/validate_data.py`.
* **Runtime:** The app fetches a simplified GeoJSON (`county-geometry-v2.geojson`), attaches county wage thresholds once per occupation, and paints wage levels dynamically on the GPU using Mapbox GL expressions (`mapbox-gl`).

### 🛠️ Tech Stack
* **Frontend:** Next.js 16 (App Router, Server + Client Components), TypeScript, Tailwind CSS
* **Maps:** Mapbox GL JS (`react-map-gl`), Turf.js (Geospatial analysis)
* **Data Pipeline:** Python (Pandas) for ETL, Static JSON Sharding
* **Infrastructure:** Vercel (Edge Network)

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
    Create a `site/.env.local` file:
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

6.  **Verify (Lint, Types, Tests, Build)**
    ```bash
    npm run lint
    npx tsc --noEmit
    npm test
    npm run validate:data
    npm run build
    ```

## ⚖️ Data Sources & Disclaimer

**This tool is for informational purposes only and does not constitute legal advice.**

* **Wage Data:** Official U.S. Department of Labor OFLC FLC Data Center.
    * *Reference Dataset:* **OFLC data series 07/2026 - 06/2027**.
* **LCA Data:** OFLC Historical Disclosure Data (FY 2022 – 2026).
* **Data Updates:**
    * Wage Levels: Updated Annually (July).
    * Company Filings: Updated Quarterly.

## 👤 Author

**Akshay Jain**
* LinkedIn: [@akshayjain128](https://www.linkedin.com/in/akshayjain128/)
* GitHub: [@idealidler](https://github.com/idealidler)

---
*Built with ☕️ and 💻 to support the immigrant community.*