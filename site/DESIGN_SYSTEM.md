# WageMap Design System

Engineering reference for **wagelevelh1b.com** (`site/`). Every color token, typography rule, spacing value, radius, shadow, contrast ratio, and component class in this document mirrors the live source code.

---

## 1. Overview & Architecture

WageMap uses a **single source of truth** architecture with zero extra runtime dependencies:

```text
site/src/styles/design-tokens.css   ← Canonical CSS custom properties (:root)
        │
        ├──▶ site/src/app/globals.css
        │      • @import "../styles/design-tokens.css"
        │      • @theme inline (Tailwind v4 utility bridge)
        │      • Base styles, focus ring, reduced-motion, Mapbox popup reset
        │      • @layer components (reusable .type-*, .btn-*, .card-*, .badge-*, .alert-* classes)
        │
        └──▶ site/src/lib/designTokens.ts
               • Typed pure-TS mirror (zero DOM/browser globals)
               • Runs cleanly under `node --experimental-strip-types --test`
               • Used ONLY where CSS variables cannot run (Mapbox GL paint, SVG attributes,
                 canvas/chart configs, dynamic inline badge styles)
```

### Keeping CSS & JS Tokens Synchronized

- **Never** invent a color in `designTokens.ts` that does not exist in `design-tokens.css`, or vice versa.
- When updating any token value, update **both** `site/src/styles/design-tokens.css` and `site/src/lib/designTokens.ts` in the same change.
- For UI components rendered by React/DOM, prefer Tailwind semantic utilities (e.g., `bg-bg-surface`, `text-text-secondary`, `border-border`) or component classes (`.btn-primary`, `.card-container`, `.badge-l4`).
- Use `var(--color-...)` when a CSS custom property is required directly (for example, notice chip variables or inline CSS calc/borders).
- Use `site/src/lib/designTokens.ts` **only** for non-CSS contexts (Mapbox GL expressions, SVG fills such as `BrandMark`, or dynamic style objects).

---

## 2. Color System

All contrast ratios below are verified against **WCAG 2.1**:
- **Normal text**: `>= 4.5:1` (AA) / `>= 7.0:1` (AAA)
- **Large text** (`>= 24px` regular or `>= 18.66px` bold) & **non-text UI graphics**: `>= 3.0:1`

### 2.1 Brand Colors

| Token (`design-tokens.css`) | Tailwind Utility | HEX | Usage Rules | Verified Contrast |
| --- | --- | --- | --- | --- |
| `--color-brand-navy` | `bg-brand-navy` / `text-brand-navy` | `#17365d` | Deep trust anchor, notice bar surface, dark accents | `#ffffff` on navy: **12.19:1** (AAA); `#f8fafc` on navy: **11.65:1** (AAA) |
| `--color-brand-primary` | `bg-brand-primary` / `text-brand-primary` | `#2563eb` | Primary CTAs, active tabs, links, focus border, eyebrows | `#ffffff` on primary: **5.17:1** (AA); on `#fff` **5.17:1**, `#f8fafc` **4.94:1**, `#eff6ff` **4.75:1**, `#f1f5f9` **4.72:1** (all AA) |
| `--color-brand-primary-hover` | `bg-brand-primary-hover` / `text-brand-primary-hover` | `#1d4ed8` | Hover state for primary actions, `.badge-primary` text | `#ffffff` on hover: **6.70:1** (AA) |
| `--color-brand-primary-active` | `bg-brand-primary-active` | `#1e40af` | Active/pressed state for primary buttons | `#ffffff` on active: **8.72:1** (AAA) |
| `--color-brand-primary-muted` | `bg-brand-primary-muted` | `#eff6ff` | Soft highlight tint (`.card-info`, `.badge-primary`, `::selection`) | Pair with `--color-brand-primary-hover` or `--color-text-primary` |
| `--color-brand-primary-border` | `border-brand-primary-border` | `#bfdbfe` | Border for highlighted/info cards and primary badges | Pair with `--color-brand-primary-muted` or surface |

### 2.2 Neutral Colors

| Token (`design-tokens.css`) | Tailwind Utility | HEX / Value | Usage Rules | Verified Contrast |
| --- | --- | --- | --- | --- |
| `--color-bg-main` | `bg-bg-main` | `#f8fafc` | Global page background, `.dashboard-canvas` | Surface for dark ink tokens |
| `--color-bg-surface` | `bg-bg-surface` | `#ffffff` | Cards, inputs, popups, panels, table body | Primary readable surface |
| `--color-bg-subtle` | `bg-bg-subtle` | `#f1f5f9` | Table headers, secondary hovers, neutral badges, disabled bg | **Do NOT use `--color-text-muted` here** |
| `--color-bg-floating` | `bg-bg-floating` | `rgba(255, 255, 255, 0.96)` | Floating tooltips, skip link, translucent trays | Pair with `--color-text-primary` |
| `--color-text-primary` | `text-text-primary` | `#0f172a` | Headings, primary copy, table cells, inputs | **17.85:1** on `#fff`, **17.06:1** on `#f8fafc`, **16.30:1** on `#f1f5f9` (AAA) |
| `--color-text-secondary` | `text-text-secondary` | `#475569` | Body descriptions, tertiary buttons, neutral badges | **7.58:1** on `#fff`, **7.24:1** on `#f8fafc`, **6.92:1** on `#f1f5f9` (AAA/AA) |
| `--color-text-muted` | `text-text-muted` | `#64748b` | Captions, placeholders, helper text **on white or `#f8fafc` only** | **4.76:1** on `#fff`, **4.55:1** on `#f8fafc`, **4.34:1 on `#f1f5f9` (FAIL AA normal)** |
| `--color-text-muted-strong` | `text-text-muted-strong` | `#526071` | Table headers, muted labels **on `#f1f5f9` (subtle) surfaces** | **6.42:1** on `#fff`, **5.86:1** on `#f1f5f9` (AA) |
| `--color-text-inverse` | `text-text-inverse` | `#f8fafc` | Light text on brand navy / dark notice backgrounds | **11.65:1** on `#17365d` (AAA) |
| `--color-border` | `border-border` | `#e2e8f0` | Default dividers, card borders, table row borders | Structural hairline |
| `--color-border-strong` | `border-border-strong` | `#cbd5e1` | Inputs, secondary buttons, emphasized cards | Higher-definition control edge |
| `--color-border-focus` | `border-border-focus` | `#2563eb` | Keyboard focus outlines and focused input border | High visibility interactive ring |

**Interactive / helper neutral tokens** (CSS custom properties in `design-tokens.css`; use via `var(...)` or component classes):
- `--color-focus-ring`: `rgba(37, 99, 235, 0.24)` (4px focus halo)
- `--color-disabled-bg`: `#f1f5f9`
- `--color-disabled-text`: `#64748b`
- `--color-disabled-border`: `#e2e8f0`
- `--color-grid-line`: `rgba(15, 23, 42, 0.03)` (used by `.dashboard-canvas`)

> [!IMPORTANT]
> **Critical Contrast Rules for Neutrals & Buttons**
> 1. **Muted text rule**: Use `--color-text-muted` (`#64748b`) **only** on `#ffffff` (`4.76:1`) or `--color-bg-main` `#f8fafc` (`4.55:1`). On `--color-bg-subtle` (`#f1f5f9`), `#64748b` drops to **4.34:1** (fails AA for normal text). Always use `--color-text-muted-strong` (`#526071`, **5.86:1**) or `--color-text-secondary` (`#475569`, **6.92:1**) on `#f1f5f9`.
> 2. **No white text on `#d97706` or `#16a34a`**: White on `#d97706` is **3.19:1** and white on `#16a34a` is **3.30:1** — both fail WCAG AA for normal text. Always use `#b45309` (`--color-warning-solid` / `--color-wage-l2-badge-bg`, **5.02:1**) and `#15803d` (`--color-success-text` / `--color-wage-l4-badge-bg`, **5.02:1**).

### 2.3 Semantic Status Colors

| Status | Token | Tailwind Utility | HEX | Usage Rules | Verified Contrast |
| --- | --- | --- | --- | --- | --- |
| **Success** | `--color-success` | `bg-success` / `text-success` | `#16a34a` | **Graphic/dot only** (never white text) | **3.30:1** vs `#fff` (non-text AA) |
| **Success** | `--color-success-text` | `text-success-text` | `#15803d` | Text, icons, solid badge bg with white text | **5.02:1** on `#fff`; **4.79:1** on `#f0fdf4` (AA) |
| **Success** | `--color-success-bg` | `bg-success-bg` | `#f0fdf4` | `.alert-success`, `.badge-success` background | Pair with `--color-success-text` |
| **Success** | `--color-success-border` | `border-success-border` | `#bbf7d0` | Success alert/badge border | — |
| **Warning** | `--color-warning` | `bg-warning` / `text-warning` | `#d97706` | **Graphic/dot/fill only** (never white text) | **3.19:1** vs `#fff` (non-text AA) |
| **Warning** | `--color-warning-solid` | `bg-warning-solid` | `#b45309` | Solid warning badge bg with white text | **5.02:1** with `#fff` (AA) |
| **Warning** | `--color-warning-text` | `text-warning-text` | `#92400e` | `.alert-warning`, `.badge-warning` text | **7.09:1** on `#fff`; **6.84:1** on `#fffbeb` (AA/AAA) |
| **Warning** | `--color-warning-bg` | `bg-warning-bg` | `#fffbeb` | Warning alert/badge background | Pair with `--color-warning-text` |
| **Warning** | `--color-warning-border` | `border-warning-border` | `#fde68a` | Warning alert/badge border | — |
| **Error** | `--color-error` | `bg-error` / `text-error` | `#dc2626` | Base / `.btn-destructive` bg with white text | **4.83:1** with `#fff` (AA) |
| **Error** | `--color-error-hover` | `bg-error-hover` | `#b91c1c` | Hover state for `.btn-destructive` | **6.47:1** with `#fff` (AA) |
| **Error** | `--color-error-text` | `text-error-text` | `#b91c1c` | `.alert-error`, `.badge-error`, `.field-error` text | **6.47:1** on `#fff`; **5.91:1** on `#fef2f2` (AA) |
| **Error** | `--color-error-bg` | `bg-error-bg` | `#fef2f2` | Error alert/badge background | Pair with `--color-error-text` |
| **Error** | `--color-error-border` | `border-error-border` | `#fecaca` | Error alert/badge border | — |
| **Info** | `--color-info` | `bg-info` / `text-info` | `#0284c7` | Graphic/dot accent | **4.10:1** vs `#fff` (non-text AA) |
| **Info** | `--color-info-text` | `text-info-text` | `#0369a1` | `.alert-info`, `.badge-info` text | **5.93:1** on `#fff`; **5.57:1** on `#f0f9ff` (AA) |
| **Info** | `--color-info-bg` | `bg-info-bg` | `#f0f9ff` | Info alert/badge background | Pair with `--color-info-text` |
| **Info** | `--color-info-border` | `border-info-border` | `#bae6fd` | Info alert/badge border | — |

### 2.4 Notice Bar (Brand Navy)

| Token (`design-tokens.css`) | Tailwind Utility | Value | Usage Rules | Verified Contrast |
| --- | --- | --- | --- | --- |
| `--color-notice-bg` | `bg-notice-bg` | `#17365d` | Top regulatory notice banner background | Dark surface |
| `--color-notice-fg` | `text-notice-fg` | `#f8fafc` | Primary notice bar text | **11.65:1** on `notice-bg` (AAA) |
| `--color-notice-muted` | `text-notice-muted` | `#cbd5e1` | Secondary notice copy | **8.21:1** on `notice-bg` (AAA) |
| `--color-notice-accent` | `text-notice-accent` | `#93c5fd` | Highlighted notice link / accent label | **6.76:1** on `notice-bg` (AA) |
| `--color-notice-chip-bg` | *(CSS var only)* | `rgba(147, 197, 253, 0.16)` | Subtle pill chip inside notice bar | Use via `var(--color-notice-chip-bg)` |
| `--color-notice-chip-border` | *(CSS var only)* | `rgba(147, 197, 253, 0.35)` | Pill chip border inside notice bar | Use via `var(--color-notice-chip-border)` |

### 2.5 H-1B Wage Level 1–4 Unified Visual Identity

Every surface in WageMap — Mapbox choropleth, legends, `BrandMark`, rulers, charts, popups, cards, and tables — MUST use the exact same semantic mapping per H-1B wage tier.

| Tier | Label | CSS Class (Soft / Solid) | Fill (`-fill` / map) | Graphic (`-graphic`) | Solid Badge Bg (`-badge-bg`) | Soft Text (`-text`) | Soft Bg (`-bg`) | Soft Border (`-border`) | Verified Contrast (Soft / Solid w/ `#fff`) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Level IV** | `L4` / Experienced | `.badge-l4` / `.badge-solid-l4` | `#10b981` *(green, no white text!)* | `#10b981` | `#047857` | `#047857` | `#ecfdf5` | `#6ee7b7` | **5.21:1** / **5.48:1** |
| **Level III** | `L3` / Qualified | `.badge-l3` / `.badge-solid-l3` | `#2563eb` *(blue)* | `#2563eb` | `#2563eb` | `#1d4ed8` | `#eff6ff` | `#93c5fd` | **6.16:1** / **5.17:1** |
| **Level II** | `L2` / Developing | `.badge-l2` / `.badge-solid-l2` | `#f59e0b` *(orange)* | `#f59e0b` | `#f59e0b` *(dark `#0f172a` text)* | `#b45309` | `#fffbeb` | `#fcd34d` | **4.84:1** / **8.31:1** |
| **Level I** | `L1` / Entry | `.badge-l1` / `.badge-solid-l1` | `#ef4444` *(red, no white text!)* | `#ef4444` | `#b91c1c` | `#b91c1c` | `#fef2f2` | `#fca5a5` | **5.91:1** / **6.47:1** |
| **Below L1** | Below Level I | `getWageLevelBadgeStyle("below")` | `#cbd5e1` | — | `#f1f5f9` (neutral tint) | `#475569` | `#f1f5f9` | `#cbd5e1` | **6.92:1** / neutral |
| **No Data** | No Data | `getWageLevelBadgeStyle("noData")` | `#f5f7fa` | — | `#f8fafc` (neutral tint) | `#475569` | `#f8fafc` | `#e2e8f0` | **7.06:1** / neutral |
| **Drop 2+** | 2027 Rule Impact Alert | `--color-wage-drop-major-*` | `#c2410c` *(burnt orange)* | — | `#c2410c` | `#9a3412` | `#fff7ed` | `#fed7aa` | **6.88:1** / **5.18:1** |

All CSS tokens follow the pattern `--color-wage-{l4|l3|l2|l1}-{fill|graphic|badge-bg|text|bg|border}`, `--color-wage-{below|nodata}-{fill|text|bg|border}`, and `--color-wage-drop-major-{fill|text|bg|border}`, and every one is exposed in Tailwind `@theme inline` (e.g., `bg-wage-l2-bg text-wage-l2-text border-wage-l2-border`).

> [!WARNING]
> **Mandatory Non-Color Label Rule**
> Never communicate wage tier with color alone (colorblindness and low-contrast displays). Always pair colored dots, bars, or fills with explicit text labels (`Level IV`, `L4`, `Level II`, `Below L1`, `No Data`, `Drop 2+`).

#### TypeScript Helpers (`site/src/lib/designTokens.ts`)

```tsx
import {
  DESIGN_COLORS,
  WAGE_LEVEL_MAP_COLORS,
  WAGE_LEVEL_TOKENS,
  getWageLevelBadgeStyle,
  getWageLevelSolidBadgeStyle,
} from "@/lib/designTokens";

// 1. Soft-tinted badge (WCAG AA >= 5.91:1 for L1–L4, >= 6.92:1 for below/noData)
<span
  className="badge"
  style={getWageLevelBadgeStyle("L2")} // Accepts 1–4, "L1"–"L4", "I"–"IV", "below", "noData"
>
  Level II
</span>

// 2. Solid badge (WCAG AA >= 5.17:1; uses #b91c1c L1, #f59e0b w/ #0f172a L2, #2563eb L3, #047857 L4)
<span
  className="badge"
  style={getWageLevelSolidBadgeStyle(2)}
>
  L2
</span>

// 3. Mapbox GL fill-color expression
const fillColorExpression = [
  "match",
  ["get", "tier"],
  4, WAGE_LEVEL_MAP_COLORS.L4,
  3, WAGE_LEVEL_MAP_COLORS.L3,
  2, WAGE_LEVEL_MAP_COLORS.L2,
  1, WAGE_LEVEL_MAP_COLORS.L1,
  "below", WAGE_LEVEL_MAP_COLORS.below,
  WAGE_LEVEL_MAP_COLORS.noData,
];
```

---

## 3. Typography System

### 3.1 Font Family & Numeric Rendering

- **Primary font**: `Inter`, loaded once via `next/font/google` in `site/src/app/layout.tsx`:
  ```tsx
  const inter = Inter({
    subsets: ["latin"],
    variable: "--font-inter",
    display: "swap",
  });
  ```
- **Stack variables**:
  - `--font-sans-stack`: `var(--font-inter), "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
  - `--font-mono-stack`: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` (system fallback for rare literal code snippets only — do not load a second webfont)
- **Tabular numerals**: Apply `.tabular-nums` or `.type-numeric` to **every** salary figure, percentage, delta, SOC code, filing count, year, and data table column. Both `.tabular-nums`, `.type-numeric`, and `.font-mono` apply `font-variant-numeric: tabular-nums lining-nums`.
- **Body baseline**: `font-variant-numeric: proportional-nums`, antialiased (`-webkit-font-smoothing: antialiased`).

### 3.2 Hierarchy Scale

All type classes live in `@layer components` inside `site/src/app/globals.css`.

| Role | Class | Desktop (`>= 1024px`) | Tablet (`>= 640px`) | Mobile (`< 640px`) | Line-Height | Weight | Letter-Spacing | Default Color Token |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Display | `.type-display` | `40px` (`2.5rem`) | `36px` (`2.25rem`) | `32px` (`2rem`) | `1.1` / `1.12` (mob/tab) | `700` | `-0.03em` | `--color-text-primary` |
| H1 | `.type-h1` | `32px` (`2rem`) | `30px` (`1.875rem`) | `26px` (`1.625rem`) | `1.18` / `1.2` (mob/tab) | `700` | `-0.025em` | `--color-text-primary` |
| H2 | `.type-h2` | `24px` (`1.5rem`) | `22px` (`1.375rem`) | `20px` (`1.25rem`) | `1.25` / `1.28` (mob/tab) | `700` | `-0.02em` | `--color-text-primary` |
| H3 | `.type-h3` | `18px` (`1.125rem`) | `18px` | `18px` | `1.35` | `600` | `-0.015em` | `--color-text-primary` |
| H4 | `.type-h4` | `16px` (`1rem`) | `16px` | `16px` | `1.4` | `600` | `-0.01em` | `--color-text-primary` |
| Body Large | `.type-body-lg` | `18px` (`1.125rem`) | `18px` | `18px` | `1.6` | `400` | `0` | `--color-text-secondary` |
| Body Regular | `.type-body` | `16px` (`1rem`) | `16px` | `16px` | `1.55` | `400` | `0` | `--color-text-primary` |
| Body Small | `.type-body-sm` | `14px` (`0.875rem`) | `14px` | `14px` | `1.5` | `400` | `0` | `--color-text-secondary` |
| Caption | `.type-caption` | `12px` (`0.75rem`) | `12px` | `12px` | `1.4` | `500` | `0` | `--color-text-muted` |
| Label | `.type-label` | `13px` (`0.8125rem`) | `13px` | `13px` | `1.35` | `600` | `0` | `--color-text-primary` |
| Eyebrow | `.type-eyebrow` | `12px` (`0.75rem`) | `12px` | `12px` | `1.333` | `700` | `0.08em` (uppercase) | `--color-brand-primary` |
| Button | `.type-button` | `14px` (`0.875rem`) | `14px` | `14px` | `1.25` | `600` | `0` | Inherited |
| Input | `.type-input` | `15px` (`0.9375rem`) | `15px` | `15px` *(use `16px` on mobile!)* | `1.4` | `500` | `0` | Inherited |
| Navigation | `.type-nav` | `14px` (`0.875rem`) | `14px` | `14px` | `1.25` | `500` | `0` | Inherited |
| Table Header | `.type-table-head` | `12px` (`0.75rem`) | `12px` | `12px` | `1.333` | `600` | `0.06em` (uppercase) | `--color-text-muted-strong` |
| Table Cell | `.type-table-cell` | `14px` (`0.875rem`) | `14px` | `14px` | `1.45` | `400` | `0` | `--color-text-primary` |
| Stat | `.type-stat` | `28px` (`1.75rem`) | `28px` (`1.75rem`) | `24px` (`1.5rem`) | `1.15` | `700` | `-0.025em` | `--color-text-primary` *(tabular)* |

*Minimum readable text size rule: **12px (`text-xs` / `--text-caption-size` / `--text-table-head-size`)** is the universal floor for all UI copy, badges, eyebrows, table headers, helper text, and captions. Never add `text-[9px]`, `text-[10px]`, or `text-[11px]` utilities.*

---

## 4. Spacing, Layout & Breakpoints

### 4.1 Spacing Scale (4px Base Grid)

| Token | Value | Pixels | Typical Usage |
| --- | --- | --- | --- |
| `--space-1` | `0.25rem` | `4px` | Tight label-to-input gap, icon gap |
| `--space-2` | `0.5rem` | `8px` | Button icon gap, section header stack, chip spacing |
| `--space-3` | `0.75rem` | `12px` | Alert gap, compact card/row padding |
| `--space-4` | `1rem` | `16px` | Mobile container gutter, metric card padding, grid gap |
| `--space-5` | `1.25rem` | `20px` | Comfortable internal card padding |
| `--space-6` | `1.5rem` | `24px` | Tablet container gutter, section header bottom margin |
| `--space-8` | `2rem` | `32px` | Desktop container gutter, major card/panel spacing |
| `--space-10` | `2.5rem` | `40px` | Large section separation |
| `--space-12` | `3rem` | `48px` | Page band vertical padding |
| `--space-16` | `4rem` | `64px` | Hero vertical padding |
| `--space-20` | `5rem` | `80px` | Top-level marketing/guide section separation |

### 4.2 Two-Container Layout System

| Class | Token | Max Width | Equivalent | Responsive Horizontal Padding | Usage |
| --- | --- | --- | --- | --- | --- |
| `.page-container` | `--container-wide` | `80rem` (`1280px`) | `max-w-7xl` | `16px` → `sm: 24px` → `lg: 32px` | Interactive map workspace, Navbar, Footer, wide data tables |
| `.page-container-narrow` | `--container-narrow` | `64rem` (`1024px`) | `max-w-5xl` | `16px` → `sm: 24px` → `lg: 32px` | Directory pages, SOC/city/state/employer guides, FAQ, policy pages |

**Layout constants & rhythm**:
- `--nav-height`: `3.75rem` (`60px`) — sticky global header height.
- Vertical rhythm: `py-8 sm:py-10 lg:py-12` for primary page content; `mb-6` via `.section-header` before tables/grids.
- Root page shell: always use `min-h-dvh` (not `min-h-screen`) to avoid mobile browser URL-bar overflow.
- `.dashboard-canvas`: subtle grid background (`36px × 36px` lines using `--color-grid-line`) over `--color-bg-main`.

### 4.3 Control Heights, Motion & Z-Index

| Category | Token | Value | Purpose |
| --- | --- | --- | --- |
| Control Heights | `--control-h-sm` | `2.25rem` (`36px`) | `.btn-sm`, `.btn-icon-sm`, compact inline controls |
| | `--control-h-md` | `2.75rem` (`44px`) | Default buttons, inputs, selects, `.btn-icon` (touch-safe) |
| | `--control-h-lg` | `3rem` (`48px`) | High-emphasis hero search/CTA controls |
| Border | `--border-width` | `1px` | Standard hairline stroke |
| Motion | `--duration-fast` | `150ms` | Hover, active, focus, tooltip transitions |
| | `--duration-normal` | `220ms` | Drawer, tray, modal transitions |
| | `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Default easing curve |
| Z-Index | `--z-base` | `0` | Page content |
| | `--z-sticky` | `20` | Sticky headers / sub-nav |
| | `--z-dropdown` | `40` | Comboboxes, menus, floating popovers |
| | `--z-nav` | `50` | Global Navbar |
| | `--z-modal` | `100` | Modals, compare tray overlays |
| | `--z-tooltip` | `150` | Tooltips |
| | `--z-skip-link` | `250` | Skip-to-main-content link |

### 4.4 Breakpoints (Tailwind Defaults)

| Prefix | Min Width | Target |
| --- | --- | --- |
| *(default)* | `0px` | Mobile phones |
| `sm:` | `640px` (`40rem`) | Large phones / small tablets |
| `md:` | `768px` (`48rem`) | Tablets |
| `lg:` | `1024px` (`64rem`) | Laptops / split map workspace |
| `xl:` | `1280px` (`80rem`) | Desktop (`--container-wide`) |
| `2xl:` | `1536px` (`96rem`) | Wide desktop displays |

---

## 5. Border Radius & Elevation (Shadows)

### 5.1 Border Radius Scale

| Token | Value | Pixels | Semantic Alias | Typical Usage |
| --- | --- | --- | --- | --- |
| `--radius-xs` | `0.25rem` | `4px` | — | Micro swatches, map legend squares |
| `--radius-sm` | `0.375rem` | `6px` | — | Badges (`.badge`), small pills |
| `--radius-md` | `0.5rem` | `8px` | `--radius-control` | Buttons, inputs, selects, tooltips, `.btn-icon-sm` |
| `--radius-lg` | `0.75rem` | `12px` | `--radius-surface` | Cards, alerts, metric tiles |
| `--radius-xl` | `1rem` | `16px` | `--radius-floating` | `.card-result`, Mapbox popups, compare trays, modals |
| `--radius-full` | `9999px` | Pill | — | Status dots, circular chips |

### 5.2 Shadow Scale (Calibrated to `#0f172a` Slate-Navy Tint)

| Token | Value | Semantic Alias | Typical Usage |
| --- | --- | --- | --- |
| `--shadow-xs` | `0 1px 2px rgba(15, 23, 42, 0.05)` | — | Buttons, `.card-metric` |
| `--shadow-sm` | `0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)` | `--shadow-surface` | Default `.card-container` |
| `--shadow-md` | `0 4px 12px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(15, 23, 42, 0.04)` | — | `.card-highlighted`, `.card-result` |
| `--shadow-lg` | `0 12px 32px rgba(15, 23, 42, 0.14), 0 2px 6px rgba(15, 23, 42, 0.05)` | `--shadow-floating` | Mapbox popups, `.tooltip-surface`, `.skip-link`, trays |

---

## 6. Component Standards

Use the pre-built classes in `site/src/app/globals.css` (`@layer components`). Do **not** override heights, radii, or backgrounds with `!`-prefixed Tailwind utilities.

### 6.1 Buttons

Variants: `.btn-primary`, `.btn-secondary`, `.btn-tertiary`, `.btn-destructive`, plus modifiers `.btn-sm` (`36px` height), `.btn-icon` (`44×44px`), and `.btn-icon-sm` (`36×36px`).

- Built-in hover, active (`scale(0.99)`), disabled (`--color-disabled-*`), and keyboard `focus-visible` ring (`0 0 0 4px var(--color-focus-ring)`).
- Never create duplicate button styles or stack `!h-*` / `!rounded-*` overrides.

```tsx
<div className="flex flex-wrap items-center gap-3">
  <button type="submit" className="btn-primary">
    Check Wage Level
  </button>
  <button type="button" className="btn-secondary">
    Compare Counties
  </button>
  <button type="button" className="btn-tertiary btn-sm">
    Reset Filters
  </button>
  <button type="button" className="btn-destructive btn-sm">
    Remove County
  </button>
  <button type="button" className="btn-icon" aria-label="Close panel">
    <X className="h-4 w-4" aria-hidden="true" />
  </button>
  <button type="button" className="btn-icon-sm" aria-label="More info">
    <Info className="h-4 w-4" aria-hidden="true" />
  </button>
</div>
```

### 6.2 Cards & Surfaces

Variants: `.card-container` (default surface), `.card-highlighted` (primary border + medium shadow), `.card-info` (soft primary tint), `.card-result` (floating result card with stronger border + `16px` radius), `.card-metric` (compact stat tile with built-in `16px` padding).

```tsx
<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
  <div className="card-container p-5">
    <h3 className="type-h3">Santa Clara County, CA</h3>
    <p className="type-body-sm mt-1">San Jose–Sunnyvale–Santa Clara MSA</p>
  </div>

  <div className="card-metric">
    <p className="type-eyebrow">Offered Salary</p>
    <p className="type-stat mt-1">$165,000</p>
    <p className="type-caption mt-1">FY 2026–27 OFLC schedule</p>
  </div>

  <div className="card-info p-5">
    <p className="type-label">Proposed 2027 Rule</p>
    <p className="type-body-sm mt-1">View how percentile shifts affect your tier.</p>
  </div>
</div>
```

### 6.3 Forms

Classes: `.input-field`, `.select-field`, `.field-label`, `.field-helper`, `.field-error`, `.select-clean` (hides native picker chevron for custom select wrappers).

- **iOS mobile zoom rule**: iOS Safari auto-zooms any focused input with `font-size < 16px`. On touch viewports, ensure text inputs/selects resolve to `>= 16px` using `text-base sm:text-[15px]` (or `text-base sm:text-sm`).
- **Placeholder contrast rule**: `.input-field::placeholder` uses `--color-text-muted` (`#64748b`, **4.76:1** on white). Never use `placeholder:text-slate-400` (`2.56:1`, fails AA).

```tsx
<div>
  <label htmlFor="salary-input" className="field-label">
    Annual Base Salary (USD)
  </label>
  <input
    id="salary-input"
    type="number"
    inputMode="numeric"
    placeholder="e.g. 145000"
    className="input-field text-base sm:text-[15px] type-numeric"
    aria-describedby="salary-helper"
  />
  <p id="salary-helper" className="field-helper">
    Enter base salary excluding bonuses or equity.
  </p>
  {/* On validation error: */}
  {/* <p className="field-error" role="alert">Enter a valid salary amount.</p> */}
</div>

<div>
  <label htmlFor="year-select" className="field-label">
    Schedule Year
  </label>
  <select id="year-select" className="select-field text-base sm:text-[15px]">
    <option value="2026-27">2026–27 (Active)</option>
    <option value="2027-est">Est. Feb 2027 (Proposed)</option>
  </select>
</div>
```

### 6.4 Data Components (Tables, Badges, Charts, Mapbox, Tooltips, Stats)

**Tables**:
```tsx
<div className="card-container overflow-x-auto">
  <table className="w-full text-left border-collapse">
    <thead>
      <tr className="table-header-row">
        <th className="px-4 py-3">County</th>
        <th className="px-4 py-3">SOC Code</th>
        <th className="px-4 py-3 text-right">Level II Threshold</th>
        <th className="px-4 py-3">Tier</th>
      </tr>
    </thead>
    <tbody>
      <tr className="hover:bg-bg-subtle/60 transition-colors">
        <td className="table-cell font-medium">King County, WA</td>
        <td className="table-cell type-numeric text-text-secondary">15-1252</td>
        <td className="table-cell type-numeric text-right">$142,896</td>
        <td className="table-cell">
          <span className="badge badge-l2">Level II</span>
        </td>
      </tr>
    </tbody>
  </table>
</div>
```

**Badges**:
- Semantic: `.badge .badge-neutral`, `.badge-primary`, `.badge-success`, `.badge-warning`, `.badge-error`, `.badge-info`
- Wage Level (soft): `.badge .badge-l1` through `.badge-l4`
- Wage Level (solid): `.badge .badge-solid-l1` through `.badge-solid-l4`
- Below / No Data: `getWageLevelBadgeStyle("below")` / `getWageLevelBadgeStyle("noData")`

**Tooltips**:
```tsx
<div role="tooltip" className="tooltip-surface max-w-xs">
  Threshold reflects the DOL OFLC 34th percentile benchmark.
</div>
```

**Charts & Mapbox**:
- Import `DESIGN_COLORS`, `WAGE_LEVEL_MAP_COLORS`, and `WAGE_LEVEL_TOKENS` from `@/lib/designTokens` inside Mapbox paint expressions and inline SVGs.
- Never hardcode hex values like `#0f9171`, `#d18417`, `#c94646`, or `#0f1d30` in chart/map layers.
- Pair every map legend dot and chart bar with an explicit tier text label (`Level I`–`Level IV`).

### 6.5 Layout & Feedback

- **Chrome**: All pages share the global `Navbar` (`--nav-height`: `60px`) and `SiteFooter`, wrapped with `<main id="main-content" className="min-h-dvh ...">` so the global `.skip-link` works on every route.
- **Containers**: `.page-container` (workspace/chrome) or `.page-container-narrow` (guides/directories).
- **Section headers**:
```tsx
<header className="section-header">
  <p className="type-eyebrow">County Breakdown</p>
  <h2 className="type-h2">Compare Prevailing Wages by Metro Area</h2>
  <p className="type-body-sm max-w-2xl">
    Sorted by Level II threshold for Software Developers (SOC 15-1252).
  </p>
</header>
```
- **Alerts**: `.alert` paired with `.alert-info`, `.alert-warning`, `.alert-error`, or `.alert-success`:
```tsx
<div className="alert alert-warning" role="status">
  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
  <p>Under the proposed rule, this role drops 2 tiers from Level III to Level I.</p>
</div>
```
- **Overlays / Trays / Popups**: Use `.card-result` or `--shadow-floating` with `--radius-floating` (`16px`). Mapbox popups are styled globally via `.mapboxgl-popup-content` and `.mapboxgl-popup-tip` in `globals.css` (do not add redundant `!rounded-2xl` classes).

### 6.6 Micro-Copy Conventions

- **Directional transitions**: Use Unicode arrow `→` (e.g., `Level III → Level I`), not ASCII `->`. Ensure arrow glyphs have sufficient contrast (`--color-text-muted` on white, not `text-slate-300`).
- **Multipliers & dimensions**: Use Unicode `×` (e.g., `44×44px`, `2×`).
- **Currency formatting**: Consistent USD format with leading `$` and thousands separators, no stray `.00` on rounded annual salaries (e.g., `$142,500`). Always pair with `type-numeric` / `tabular-nums`.
- **Year ranges**: Use en-dash `–` (e.g., `2026–27`).

---

## 7. Accessibility Standards (WCAG 2.1 AA)

1. **Color Contrast**:
   - Normal text (`< 24px` regular / `< 18.66px` bold): **>= 4.5:1**.
   - Large text and non-text UI components/graphics (borders, dots, chart bars, focus rings): **>= 3.0:1**.
   - Always check `--color-text-muted` (`#64748b`) placement — use `--color-text-muted-strong` (`#526071`) on `--color-bg-subtle` (`#f1f5f9`).
2. **Never Rely on Color Alone**:
   - Wage Levels I–IV, Below L1, No Data, and Drop 2+ alerts MUST always include readable text labels or accessible names alongside color swatches.
3. **Keyboard & Focus Indicators**:
   - `globals.css` defines `*:focus-visible { outline: 2px solid var(--color-border-focus); outline-offset: 2px; }`.
   - Component buttons/inputs replace that with `box-shadow: 0 0 0 4px var(--color-focus-ring)`.
   - **Never** write `outline-none` or `focus-visible:outline-none` unless a visible focus indicator (`focus-visible:ring-*` or `focus-within:ring-*` on the direct interactive wrapper) is present.
4. **Touch Targets**:
   - Primary mobile buttons, inputs, selects, and `.btn-icon` use `--control-h-md` (**44×44px**).
   - Compact inline icon actions (`.btn-icon-sm`, `.btn-sm`) use a minimum of `--control-h-sm` (**36×36px**). Avoid `h-6 w-6` / `h-7 w-7` buttons on touch interfaces.
5. **Motion**:
   - `globals.css` enforces a global `@media (prefers-reduced-motion: reduce)` rule collapsing animations, transitions, and smooth scrolling.
6. **Structure & Landmarks**:
   - Global `.skip-link` jumps to `#main-content` — every page layout must provide `<main id="main-content">`.
   - Maintain a **single `<h1>`** per page and logical heading order (`h1` → `h2` → `h3`).
   - Use `min-h-dvh` instead of `min-h-screen` on full-height page shells.

---

## 8. Governance & Adding New Components / Exceptions

### 8.1 Adding a New Page or Component Checklist

- [ ] Reuses existing `.page-container` or `.page-container-narrow`, `Navbar`, `SiteFooter`, and `<main id="main-content">`.
- [ ] Uses `min-h-dvh` for page-level height.
- [ ] Uses only semantic tokens (`--color-*`, Tailwind `@theme` utilities, or `site/src/lib/designTokens.ts`) — zero raw HEX/RGB/HSL or raw palette classes (`slate-*`, `blue-*`, `amber-*`, `red-*`, etc.).
- [ ] Uses `Inter` only; applies `type-*` classes and `tabular-nums` / `type-numeric` for all numbers and SOC codes.
- [ ] Respects the universal `12px` minimum readable text size.
- [ ] Reuses `.btn-*`, `.card-*`, `.input-field`, `.select-field`, `.badge-*`, `.alert-*`, `.table-header-row`, `.table-cell`, and `.tooltip-surface`.
- [ ] Meets WCAG 2.1 AA contrast, includes visible focus indicators, touch-safe targets, and non-color wage-tier labels.
- [ ] Passes `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, and `npm run build:export` inside `site/`.

### 8.2 Documenting Legitimate Exceptions

Exceptions are allowed only for concrete technical, data-visualization, or regulatory requirements (e.g., a Mapbox multi-stop sequential ramp or required legal/DOL badge format). To introduce one:

1. Add a brief inline comment explaining **why** existing tokens cannot satisfy the requirement.
2. Record the exception in a new row under an "Approved Exceptions" table below, noting the file path, token/value, reason, and contrast verification.
3. Update both `design-tokens.css` and `designTokens.ts` if the exception introduces a reusable color token.

### 8.3 Removed Legacy Tokens (DO NOT Reintroduce)

All legacy pre-design-system aliases have been removed from `site/src/styles/design-tokens.css` and `globals.css`. Use only the canonical replacements below:

| Removed Legacy Token | Canonical Replacement |
| --- | --- |
| `--background` | `--color-bg-surface` |
| `--background-alt` | `--color-bg-main` |
| `--surface-muted` | `--color-bg-subtle` |
| `--surface-raised` | `--color-bg-surface` |
| `--surface-floating` | `--color-bg-floating` |
| `--foreground` | `--color-text-primary` |
| `--foreground-secondary` | `--color-text-secondary` |
| `--foreground-muted` | `--color-text-muted` *(or `--color-text-muted-strong` on `#f1f5f9`)* |
| `--brand-primary` | `--color-brand-primary` |
| `--brand-primary-hover` | `--color-brand-primary-hover` |
| `--brand-primary-muted` | `--color-brand-primary-muted` |
| `--brand-success` | `--color-wage-l4-text` *(or `--color-success-text` for non-tier status)* |
| `--brand-success-bg` | `--color-wage-l4-bg` *(or `--color-success-bg`)* |
| `--brand-accent` | `--color-wage-l2-text` *(or `--color-warning-text`)* |
| `--brand-accent-bg` | `--color-wage-l2-bg` *(or `--color-warning-bg`)* |
| `--brand-warning` | `--color-wage-l1-text` *(or `--color-error-text`)* |
| `--brand-warning-bg` | `--color-wage-l1-bg` *(or `--color-error-bg`)* |
| `--notice-bg` | `--color-notice-bg` |
| `--notice-fg` | `--color-notice-fg` |
| `--notice-muted` | `--color-notice-muted` |
| `--notice-accent` | `--color-notice-accent` |
| `--border-subtle` | `--color-border` |
| `--border-strong` | `--color-border-strong` |
| `--ring-subtle` | `--color-focus-ring` |
