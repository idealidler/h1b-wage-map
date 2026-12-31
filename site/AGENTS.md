<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Design System Rules (Mandatory)

Full reference: [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md).
Single source of truth:
- CSS tokens: `src/styles/design-tokens.css`
- Tailwind bridge & component classes: `src/app/globals.css`
- Typed JS/TS mirror (Mapbox GL, SVG, inline styles only): `src/lib/designTokens.ts`

Every UI change inside `site/` MUST follow all 10 rules:

1. **Use existing design tokens** (`--color-*`, Tailwind `@theme` utilities such as `bg-bg-surface`, `text-text-secondary`, `border-border`, or `src/lib/designTokens.ts`). Removed legacy aliases (`--background`, `--foreground*`, `--brand-accent`, `--border-subtle`, etc.) must not be reintroduced.
2. **No new font families** without explicit approval. `Inter` (`--font-inter`) is the single primary font. Always apply `tabular-nums` / `type-numeric` to salaries, percentages, deltas, SOC codes, and data tables.
3. **No arbitrary colors**: Never introduce raw HEX, RGB, HSL, or raw Tailwind palette utilities (`slate-*`, `blue-*`, `amber-*`, `emerald-*`, `red-*`, etc.) when a semantic token applies.
4. **No duplicate UI styles**: Never create ad-hoc button, card, badge, alert, tooltip, or form input styles.
5. **Reuse existing primitives**: Use `.btn-*`, `.card-*`, `.input-field`, `.select-field`, `.field-*`, `.badge-*`, `.alert-*`, `.table-header-row`, `.table-cell`, and `.tooltip-surface` before inventing anything new.
6. **Follow established scales**: Use `type-*` classes (universal `12px` minimum readable text size), the `--space-*` 4px grid, `--radius-*`, and `--shadow-*` tokens.
7. **Maintain WCAG 2.1 AA accessibility**: Keep contrast `>= 4.5:1` for normal text and `>= 3.0:1` for large text/non-text UI. Never rely on color alone — always pair H-1B Wage Levels 1–4 colors with explicit text labels (`Level I–IV`, `L1–L4`, `Below L1`, `No Data`). Never remove focus outlines without a visible replacement.
8. **Consistent page chrome & layout**: All new pages must use `.page-container` (`max-w-7xl`) or `.page-container-narrow` (`max-w-5xl`), shared `Navbar`/`SiteFooter`, `<main id="main-content">`, a single `<h1>`, and `min-h-dvh` (never `min-h-screen`).
9. **Document legitimate exceptions**: Any approved deviation (e.g., data-vis color ramp, regulatory requirement) must be documented both inline with a brief comment and in `DESIGN_SYSTEM.md`.
10. **No `!`-prefixed or isolated overrides**: Do not override global design tokens or component classes (heights, radii, colors, shadows) with `!` utilities or component-local CSS without documented justification.

### Critical Contrast & Wage-Level Reminders

- On `--color-bg-subtle` (`#f1f5f9`), use `text-text-muted-strong` (`#526071`, 5.86:1) or `text-text-secondary` (`#475569`, 6.92:1) — **not** `text-text-muted` (`#64748b`, 4.34:1 fails AA).
- Never put white text on `#ef4444` (3.76:1), `#f59e0b` (2.15:1), or `#10b981` (2.54:1). Use `.badge-solid-l1` (`#b91c1c`, 6.47:1 w/ white), `.badge-solid-l2` (`#f59e0b`, 8.31:1 w/ `#0f172a` dark text — matches orange map!), `.badge-solid-l3` (`#2563eb`, 5.17:1 w/ white), and `.badge-solid-l4` (`#047857`, 5.48:1 w/ white), or soft `.badge-l*`. The canonical map/wage-level palette (from Dec 28 commit `1fe5422`) is **L1 Red `#ef4444` · L2 Orange `#f59e0b` · L3 Blue `#2563eb` · L4 Green `#10b981` · Drop 2+ `#c2410c`**.
- For non-CSS contexts (Mapbox GL, SVG fills, dynamic badge objects), import `DESIGN_COLORS`, `WAGE_LEVEL_MAP_COLORS`, `getWageLevelBadgeStyle`, or `getWageLevelSolidBadgeStyle` from `@/lib/designTokens`.

### Allowed vs. Forbidden

| Pattern | Allowed | Forbidden |
| --- | --- | --- |
| Surface & text | `bg-bg-surface text-text-primary border-border` | `bg-white text-slate-900 border-gray-200` |
| Muted text on subtle bg | `bg-bg-subtle text-text-muted-strong` | `bg-bg-subtle text-text-muted` or `text-slate-400` |
| Primary action | `<button className="btn-primary">` | Custom `bg-blue-600 rounded-xl h-10` button |
| Secondary override | `<button className="btn-secondary btn-sm">` | `<button className="btn-secondary !h-8 !rounded-full">` |
| Wage level badge (JS) | `style={getWageLevelSolidBadgeStyle(2)}` | `style={{ background: "#d97706", color: "#fff" }}` |
| Page height & width | `min-h-dvh` + `.page-container-narrow` | `min-h-screen` + arbitrary `max-w-[1100px]` |
| Tiny labels | `text-xs` (`12px`) / `.type-table-head` | `text-[9px]`, `text-[10px]`, `text-[11px]` |
| Input mobile font size | `input-field text-base sm:text-[15px]` | `text-xs` / `text-sm` on mobile inputs (iOS zoom) |
| Legacy token usage | `var(--color-brand-primary)` | `var(--brand-primary)` / `var(--foreground-muted)` |

### Pre-Completion Verification Checklist

Run from `site/` before marking any UI task complete:

```bash
# 1. Check for raw Tailwind palette colors, arbitrary hex, tiny text, or legacy aliases in src/
grep -rnE "(slate|gray|zinc|neutral|stone|blue|amber|emerald|green|red|orange|yellow|sky)-[0-9]{2,3}" src/
grep -rnE "#[0-9a-fA-F]{3,8}" src/ --exclude=design-tokens.css --exclude=designTokens.ts
grep -rnE "text-\[(9|10|11)px\]" src/
grep -rnE "min-h-screen|placeholder:text-slate-400|!rounded-|!h-" src/

# 2. Typecheck, lint, test, and build (server + static export)
npx tsc --noEmit
npm run lint
npm test
npm run build
npm run build:export
```

If modifying `src/styles/design-tokens.css` or `src/lib/designTokens.ts`, verify that every mirrored HEX value stays 100% synchronized.
