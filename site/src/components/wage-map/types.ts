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

export const COLORS = {
  L4: "#10b981",
  L3: "#2563eb",
  L2: "#f59e0b",
  L1: "#ef4444",
  BELOW_L1: "#cbd5e1",
  NONE: "#f5f7fa",
};

export const MAP_COLOR_KEY = [
  {
    level: 4 as const,
    short: "L4",
    label: "Level IV",
    entries: "4x",
    odds: "~61%",
    color: COLORS.L4,
    textColor: "#047857",
    cardTone: "border-emerald-300 bg-emerald-50/70 text-emerald-900",
  },
  {
    level: 3 as const,
    short: "L3",
    label: "Level III",
    entries: "3x",
    odds: "~46%",
    color: COLORS.L3,
    textColor: "#1d4ed8",
    cardTone: "border-blue-300 bg-blue-50/70 text-blue-900",
  },
  {
    level: 2 as const,
    short: "L2",
    label: "Level II",
    entries: "2x",
    odds: "~30%",
    color: COLORS.L2,
    textColor: "#b45309",
    cardTone: "border-amber-300 bg-amber-50/70 text-amber-950",
  },
  {
    level: 1 as const,
    short: "L1",
    label: "Level I",
    entries: "1x",
    odds: "~15%",
    color: COLORS.L1,
    textColor: "#b91c1c",
    cardTone: "border-red-300 bg-red-50/70 text-red-900",
  },
] as const;

export const FR_RULE_URL =
  "https://www.federalregister.gov/documents/2025/12/29/2025-23853/weighted-selection-process-for-registrants-and-petitioners-seeking-to-file-cap-subject-h-1b";

export function getTierBadgeStyle(level: 0 | 1 | 2 | 3 | 4): string {
  if (level === 4) return "border-emerald-200 bg-emerald-50 text-[var(--brand-success)]";
  if (level === 3) return "border-blue-200 bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]";
  if (level === 2) return "border-amber-200 bg-amber-50 text-[var(--brand-accent)]";
  if (level === 1) return "border-red-200 bg-red-50 text-[var(--brand-warning)]";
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
