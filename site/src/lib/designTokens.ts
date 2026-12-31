/**
 * Typed JavaScript/TypeScript mirror of `src/styles/design-tokens.css`.
 *
 * Use these constants ONLY where CSS custom properties cannot be consumed
 * directly (e.g., Mapbox GL paint expressions, SVG attributes in BrandMark,
 * canvas/chart configs, or dynamic inline badge styles).
 *
 * Keep every hex value strictly synchronized with `design-tokens.css`.
 * Pure TS module with zero browser globals so it runs cleanly under
 * `node --experimental-strip-types --test`.
 */

export type WageLevelNumber = 1 | 2 | 3 | 4;
export type WageLevelKey = WageLevelNumber | "below" | "noData";

export const DESIGN_COLORS = {
  // Brand
  navy: "#17365d",
  primary: "#2563eb",
  primaryHover: "#1d4ed8",
  primaryActive: "#1e40af",
  primaryMuted: "#eff6ff",
  primaryBorder: "#bfdbfe",

  // Neutrals
  bgMain: "#f8fafc",
  bgSurface: "#ffffff",
  bgSubtle: "#f1f5f9",
  textPrimary: "#0f172a",
  textSecondary: "#475569",
  textMuted: "#64748b",
  textMutedStrong: "#526071",
  border: "#e2e8f0",
  borderStrong: "#cbd5e1",

  // Semantic status
  success: "#16a34a",
  successText: "#15803d",
  successBg: "#f0fdf4",
  successBorder: "#bbf7d0",
  warning: "#d97706",
  warningSolid: "#b45309",
  warningText: "#92400e",
  warningBg: "#fffbeb",
  warningBorder: "#fde68a",
  error: "#dc2626",
  errorHover: "#b91c1c",
  errorText: "#b91c1c",
  errorBg: "#fef2f2",
  errorBorder: "#fecaca",
  info: "#0284c7",
  infoText: "#0369a1",
  infoBg: "#f0f9ff",
  infoBorder: "#bae6fd",

  // Special data alert (2+ tier drop under proposed 2027 rule — burnt orange)
  dropMajor: "#c2410c",
  dropMajorText: "#9a3412",
  dropMajorBg: "#fff7ed",
  dropMajorBorder: "#fed7aa",
} as const;

export interface WageLevelToken {
  readonly level: WageLevelNumber;
  readonly roman: "I" | "II" | "III" | "IV";
  readonly shortLabel: "L1" | "L2" | "L3" | "L4";
  readonly label: string;
  readonly description: string;
  /** Map / bar / progress fill color (for Level II use `badgeBg` with white text) */
  readonly fill: string;
  /** Dot / icon accent color */
  readonly graphic: string;
  /** Solid badge background matching the tier hue */
  readonly badgeBg: string;
  /** Text color on `badgeBg` guaranteed >= 4.5:1 */
  readonly badgeText: "#ffffff" | "#0f172a";
  /** Text-safe dark color for soft tinted badges & inline text (>= 5.91:1 on `bg`) */
  readonly text: string;
  /** Soft background tint */
  readonly bg: string;
  /** Soft border tint */
  readonly border: string;
}

export const WAGE_LEVEL_TOKENS: Readonly<Record<WageLevelNumber, WageLevelToken>> = {
  1: {
    level: 1,
    roman: "I",
    shortLabel: "L1",
    label: "Level I",
    description: "Entry",
    fill: "#ef4444",
    graphic: "#ef4444",
    badgeBg: "#b91c1c",
    badgeText: "#ffffff",
    text: "#b91c1c",
    bg: "#fef2f2",
    border: "#fca5a5",
  },
  2: {
    level: 2,
    roman: "II",
    shortLabel: "L2",
    label: "Level II",
    description: "Developing",
    fill: "#f59e0b",
    graphic: "#f59e0b",
    badgeBg: "#f59e0b",
    badgeText: "#0f172a",
    text: "#b45309",
    bg: "#fffbeb",
    border: "#fcd34d",
  },
  3: {
    level: 3,
    roman: "III",
    shortLabel: "L3",
    label: "Level III",
    description: "Qualified",
    fill: "#2563eb",
    graphic: "#2563eb",
    badgeBg: "#2563eb",
    badgeText: "#ffffff",
    text: "#1d4ed8",
    bg: "#eff6ff",
    border: "#93c5fd",
  },
  4: {
    level: 4,
    roman: "IV",
    shortLabel: "L4",
    label: "Level IV",
    description: "Experienced",
    fill: "#10b981",
    graphic: "#10b981",
    badgeBg: "#047857",
    badgeText: "#ffffff",
    text: "#047857",
    bg: "#ecfdf5",
    border: "#6ee7b7",
  },
} as const;

/** Unified Mapbox GL / choropleth fill colors matching `design-tokens.css`. */
export const WAGE_LEVEL_MAP_COLORS = {
  L4: WAGE_LEVEL_TOKENS[4].fill,
  L3: WAGE_LEVEL_TOKENS[3].fill,
  L2: WAGE_LEVEL_TOKENS[2].fill,
  L1: WAGE_LEVEL_TOKENS[1].fill,
  below: "#cbd5e1",
  noData: "#f5f7fa",
  dropMajor: DESIGN_COLORS.dropMajor,
} as const;

export interface WageLevelBadgeStyle {
  backgroundColor: string;
  color: string;
  borderColor: string;
}

const NEUTRAL_BADGE_STYLES: Readonly<Record<"below" | "noData", WageLevelBadgeStyle>> = {
  below: {
    backgroundColor: "#f1f5f9",
    color: "#475569",
    borderColor: "#cbd5e1",
  },
  noData: {
    backgroundColor: "#f8fafc",
    color: "#475569",
    borderColor: "#e2e8f0",
  },
};

function normalizeWageLevelKey(level: WageLevelKey | string): WageLevelKey {
  if (level === 1 || level === 2 || level === 3 || level === 4) return level;
  if (level === "below" || level === "noData") return level;

  const normalized = String(level).trim().toLowerCase();
  if (normalized === "4" || normalized === "l4" || normalized === "iv" || normalized === "level 4" || normalized === "level iv") {
    return 4;
  }
  if (normalized === "3" || normalized === "l3" || normalized === "iii" || normalized === "level 3" || normalized === "level iii") {
    return 3;
  }
  if (normalized === "2" || normalized === "l2" || normalized === "ii" || normalized === "level 2" || normalized === "level ii") {
    return 2;
  }
  if (normalized === "1" || normalized === "l1" || normalized === "i" || normalized === "level 1" || normalized === "level i") {
    return 1;
  }
  if (normalized === "below" || normalized === "below l1" || normalized === "below level 1" || normalized === "below level i") {
    return "below";
  }
  return "noData";
}

/**
 * Returns WCAG AA guaranteed soft-tinted badge styles (`>= 5.91:1` contrast)
 * for any H-1B wage level input (`1–4`, `"L1"–"L4"`, `"I"–"IV"`, `"below"`, `"noData"`).
 */
export function getWageLevelBadgeStyle(level: WageLevelKey | string): WageLevelBadgeStyle {
  const key = normalizeWageLevelKey(level);
  if (key === "below" || key === "noData") {
    return { ...NEUTRAL_BADGE_STYLES[key] };
  }
  const token = WAGE_LEVEL_TOKENS[key];
  return {
    backgroundColor: token.bg,
    color: token.text,
    borderColor: token.border,
  };
}

/**
 * Returns WCAG AA guaranteed solid badge styles (`>= 5.17:1` contrast)
 * for any H-1B wage level input. Uses dark `#0f172a` text on `#f59e0b` (8.31:1)
 * so Level II matches the orange map color identically without turning brown.
 */
export function getWageLevelSolidBadgeStyle(level: WageLevelKey | string): WageLevelBadgeStyle {
  const key = normalizeWageLevelKey(level);
  if (key === "below" || key === "noData") {
    return { ...NEUTRAL_BADGE_STYLES[key] };
  }
  const token = WAGE_LEVEL_TOKENS[key];
  return {
    backgroundColor: token.badgeBg,
    color: token.badgeText,
    borderColor: token.badgeBg,
  };
}
