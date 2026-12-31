import type { WageThresholds } from "@/lib/soc";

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

/* Harmonious, colorblind-aware institutional palette matching globals.css */
export const COLORS = {
  L4: "#0f9171",
  L3: "#2357b5",
  L2: "#d18417",
  L1: "#c94646",
  BELOW_L1: "#cbd5e1",
  NONE: "#edf1f5",
};

export const MAP_COLOR_KEY = [
  {
    level: 4 as const,
    short: "L4",
    label: "Level IV",
    entries: "4x",
    odds: "~61%",
    color: COLORS.L4,
    textColor: "#0b6b53",
    cardTone: "border-[#0f9171]/60 bg-[#e7f5f1] text-[#0b6b53]",
  },
  {
    level: 3 as const,
    short: "L3",
    label: "Level III",
    entries: "3x",
    odds: "~46%",
    color: COLORS.L3,
    textColor: "#1e4f9a",
    cardTone: "border-[#2357b5]/50 bg-[#eaf1fb] text-[#1e4f9a]",
  },
  {
    level: 2 as const,
    short: "L2",
    label: "Level II",
    entries: "2x",
    odds: "~30%",
    color: COLORS.L2,
    textColor: "#8f5308",
    cardTone: "border-[#d18417]/55 bg-[#fef4e6] text-[#8f5308]",
  },
  {
    level: 1 as const,
    short: "L1",
    label: "Level I",
    entries: "1x",
    odds: "~15%",
    color: COLORS.L1,
    textColor: "#9f2d2d",
    cardTone: "border-[#c94646]/55 bg-[#fceeee] text-[#9f2d2d]",
  },
] as const;

export const FR_RULE_URL =
  "https://www.federalregister.gov/documents/2025/12/29/2025-23853/weighted-selection-process-for-registrants-and-petitioners-seeking-to-file-cap-subject-h-1b";

export function getTierBadgeStyle(level: 0 | 1 | 2 | 3 | 4): string {
  if (level === 4) return "border-[#0f9171]/35 bg-[#e7f5f1] text-[var(--brand-success)]";
  if (level === 3) return "border-[#2357b5]/30 bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]";
  if (level === 2) return "border-[#d18417]/40 bg-[#fef4e6] text-[var(--brand-accent)]";
  if (level === 1) return "border-[#c94646]/35 bg-[#fceeee] text-[var(--brand-warning)]";
  return "border-slate-300 bg-slate-100 text-slate-700";
}

export function getSolidTierColor(level: 0 | 1 | 2 | 3 | 4): string {
  if (level === 4) return COLORS.L4;
  if (level === 3) return COLORS.L3;
  if (level === 2) return COLORS.L2;
  if (level === 1) return COLORS.L1;
  return "#64748b";
}

export function padFips(fips: string | number): string {
  return String(fips).trim().padStart(5, "0");
}
