import type { WageThresholds } from "@/lib/soc";
import {
  DESIGN_COLORS,
  WAGE_LEVEL_MAP_COLORS,
  WAGE_LEVEL_TOKENS,
  getWageLevelBadgeStyle,
} from "@/lib/designTokens";

export type MapViewMode = "current" | "projected2027";

export interface WageData extends WageThresholds {
  s: string;
  c: string;
}

export interface WageFeatureProperties extends WageData {
  fips?: string;
  p1?: number;
  p2?: number;
  p3?: number;
  p4?: number;
}

export interface ActivePopupData {
  longitude: number;
  latitude: number;
  properties: WageFeatureProperties;
}

export interface StateCountyOption {
  name: string;
  fips: number;
}

export interface StateLocationGroup {
  state: string;
  counties: StateCountyOption[];
}

/* Unified WCAG-verified palette derived from designTokens.ts */
export const COLORS = {
  L4: WAGE_LEVEL_MAP_COLORS.L4,
  L3: WAGE_LEVEL_MAP_COLORS.L3,
  L2: WAGE_LEVEL_MAP_COLORS.L2,
  L1: WAGE_LEVEL_MAP_COLORS.L1,
  BELOW_L1: WAGE_LEVEL_MAP_COLORS.below,
  NONE: WAGE_LEVEL_MAP_COLORS.noData,
  DROP_MAJOR: WAGE_LEVEL_MAP_COLORS.dropMajor,
} as const;

export const MAP_COLOR_KEY = [
  {
    level: 4 as const,
    short: WAGE_LEVEL_TOKENS[4].shortLabel,
    label: WAGE_LEVEL_TOKENS[4].label,
    entries: "4×",
    odds: "~61%",
    color: COLORS.L4,
    textColor: WAGE_LEVEL_TOKENS[4].text,
    badgeStyle: getWageLevelBadgeStyle(4),
    cardTone: "badge-l4",
  },
  {
    level: 3 as const,
    short: WAGE_LEVEL_TOKENS[3].shortLabel,
    label: WAGE_LEVEL_TOKENS[3].label,
    entries: "3×",
    odds: "~46%",
    color: COLORS.L3,
    textColor: WAGE_LEVEL_TOKENS[3].text,
    badgeStyle: getWageLevelBadgeStyle(3),
    cardTone: "badge-l3",
  },
  {
    level: 2 as const,
    short: WAGE_LEVEL_TOKENS[2].shortLabel,
    label: WAGE_LEVEL_TOKENS[2].label,
    entries: "2×",
    odds: "~30%",
    color: COLORS.L2,
    textColor: WAGE_LEVEL_TOKENS[2].text,
    badgeStyle: getWageLevelBadgeStyle(2),
    cardTone: "badge-l2",
  },
  {
    level: 1 as const,
    short: WAGE_LEVEL_TOKENS[1].shortLabel,
    label: WAGE_LEVEL_TOKENS[1].label,
    entries: "1×",
    odds: "~15%",
    color: COLORS.L1,
    textColor: WAGE_LEVEL_TOKENS[1].text,
    badgeStyle: getWageLevelBadgeStyle(1),
    cardTone: "badge-l1",
  },
] as const;

export const FR_RULE_URL =
  "https://www.federalregister.gov/documents/2025/12/29/2025-23853/weighted-selection-process-for-registrants-and-petitioners-seeking-to-file-cap-subject-h-1b";

export function getTierBadgeStyle(level: 0 | 1 | 2 | 3 | 4): string {
  if (level === 4) return "badge-l4";
  if (level === 3) return "badge-l3";
  if (level === 2) return "badge-l2";
  if (level === 1) return "badge-l1";
  return "border-[var(--color-wage-below-border)] bg-[var(--color-wage-below-bg)] text-[var(--color-wage-below-text)]";
}

export function getSolidTierColor(level: 0 | 1 | 2 | 3 | 4): string {
  if (level === 4) return COLORS.L4;
  if (level === 3) return COLORS.L3;
  if (level === 2) return COLORS.L2;
  if (level === 1) return COLORS.L1;
  return DESIGN_COLORS.textMuted;
}

export function padFips(fips: string | number): string {
  return String(fips).trim().padStart(5, "0");
}
