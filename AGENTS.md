# H-1B GeoWage (WageMap) — Agent & Developer Guide

Before making any frontend, CSS, layout, chart, or map UI changes inside `site/`, read both canonical documents first:

- **Rules & Verification Checklist**: [`site/AGENTS.md`](./site/AGENTS.md)
- **Full Design System Reference**: [`site/DESIGN_SYSTEM.md`](./site/DESIGN_SYSTEM.md)

## Core Frontend Mandate

- `site/src/styles/design-tokens.css` is the single source of truth for all visual tokens, mirrored in `site/src/lib/designTokens.ts` (for Mapbox GL, SVG, and inline badge styles) and exposed via `site/src/app/globals.css`.
- Use semantic design tokens and existing `.btn-*` / `.card-*` / `.input-field` / `.badge-*` / `.alert-*` / `.type-*` classes. Do not introduce arbitrary HEX/RGB/HSL values, raw Tailwind palette classes (`slate-*`, `blue-*`, `amber-*`, `red-*`, etc.), new font families, or duplicate component styles.
- Keep `Inter` as the single primary font (with `tabular-nums` / `type-numeric` for all salaries, percentages, deltas, and SOC codes), preserve WCAG 2.1 AA contrast (`>= 4.5:1` normal text, `>= 3.0:1` large text/UI), and always pair H-1B Wage Level 1–4 colors with explicit text labels.
- Run `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`, and `npm run build:export` from `site/` to verify changes.
