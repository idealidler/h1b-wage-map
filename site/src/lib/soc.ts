export const DEFAULT_SOC_CODE = "15-1252.00";
export const DEFAULT_JOB_TITLE = "Software Developers";
export const DEFAULT_SALARY = 120000;

export interface WageThresholds {
  l1: number;
  l2: number;
  l3: number;
  l4: number;
}

export const WAGE_LEVEL_ODDS: Record<1 | 2 | 3 | 4, { label: string; entries: number; estOdds: string }> = {
  4: { label: "Level IV", entries: 4, estOdds: "~61%" },
  3: { label: "Level III", entries: 3, estOdds: "~46%" },
  2: { label: "Level II", entries: 2, estOdds: "~30%" },
  1: { label: "Level I", entries: 1, estOdds: "~15%" },
};

export interface WageDistributionSummary {
  totalCounties: number;
  level4: number;
  level3: number;
  level2: number;
  level1: number;
  belowLevel1: number;
}

export interface EmployerSocOption {
  s: string;
  t: string;
  n: number;
  y: number[];
  yc?: Record<string, number>;
  o?: string[];
}

export interface ScopedSocOption extends EmployerSocOption {
  scopedFilings: number;
  scopedYears: number[];
}

export interface YearlyTrendPoint {
  year: number;
  filings: number;
}

/** Normalizes an O*NET / SOC code to include the `.00` suffix when omitted. */
export function formatSocCode(code: string): string {
  const trimmed = code.trim();
  if (!trimmed) return "";
  return trimmed.includes(".") ? trimmed : `${trimmed}.00`;
}

/** Extracts the 6-digit base SOC code (e.g. `15-1252` from `15-1252.00`). */
export function getBaseSocCode(code: string): string {
  return code.trim().split(".")[0];
}

/** Computes the 2-character static shard filename prefix for an employer search query. */
export function getEmployerShardKey(query: string): string {
  const prefix = query.trim().slice(0, 2).toUpperCase();
  if (/^[A-Z]{2}$/.test(prefix)) return prefix;
  if (/^[A-Z]/.test(prefix)) return `${prefix[0]}_`;
  return "00";
}

/** Returns true when a county has valid positive, non-decreasing OEWS Levels I–IV. */
export function hasValidWageThresholds(thresholds: WageThresholds): boolean {
  return (
    Number.isFinite(thresholds.l1) &&
    Number.isFinite(thresholds.l2) &&
    Number.isFinite(thresholds.l3) &&
    Number.isFinite(thresholds.l4) &&
    thresholds.l1 > 0 &&
    thresholds.l2 >= thresholds.l1 &&
    thresholds.l3 >= thresholds.l2 &&
    thresholds.l4 >= thresholds.l3
  );
}

/** Looks up county wage thresholds by FIPS string/number across padded and unpadded keys. */
export function findCountyWagesByFips<T extends WageThresholds>(
  wageMapData: Record<string, T>,
  fips: string | number | null | undefined
): T | null {
  if (fips == null || fips === "") return null;
  const raw = String(fips).trim();
  if (!raw) return null;
  const numeric = Number.parseInt(raw, 10);
  return (
    wageMapData[raw] ||
    (!Number.isNaN(numeric) ? wageMapData[String(numeric)] : undefined) ||
    (!Number.isNaN(numeric) ? wageMapData[String(numeric).padStart(5, "0")] : undefined) ||
    null
  );
}

/** Determines the highest OEWS wage level (1–4) satisfied by `salary`, or 0 if below Level 1 or unavailable. */
export function getWageLevel(salary: number, thresholds: WageThresholds): 0 | 1 | 2 | 3 | 4 {
  if (!hasValidWageThresholds(thresholds)) return 0;
  if (!Number.isFinite(salary) || salary <= 0) return 0;
  if (salary >= thresholds.l4) return 4;
  if (salary >= thresholds.l3) return 3;
  if (salary >= thresholds.l2) return 2;
  if (salary >= thresholds.l1) return 1;
  return 0;
}

/** Computes how much additional salary is required to reach the next OEWS tier, or null at Level IV / invalid data. */
export function getNextWageTierDelta(
  salary: number,
  thresholds: WageThresholds
): { nextLevel: 1 | 2 | 3 | 4; gap: number } | null {
  if (!hasValidWageThresholds(thresholds)) return null;
  const safeSalary = Number.isFinite(salary) && salary > 0 ? salary : 0;
  const current = getWageLevel(safeSalary, thresholds);
  if (current === 4) return null;
  if (current === 3) return { nextLevel: 4, gap: Math.max(0, Math.round(thresholds.l4 - safeSalary)) };
  if (current === 2) return { nextLevel: 3, gap: Math.max(0, Math.round(thresholds.l3 - safeSalary)) };
  if (current === 1) return { nextLevel: 2, gap: Math.max(0, Math.round(thresholds.l2 - safeSalary)) };
  return { nextLevel: 1, gap: Math.max(0, Math.round(thresholds.l1 - safeSalary)) };
}

/** Counts how many counties with valid OEWS thresholds fall into each wage tier for a given base salary. */
export function summarizeWageDistribution(
  salary: number,
  counties: WageThresholds[]
): WageDistributionSummary {
  const summary: WageDistributionSummary = {
    totalCounties: 0,
    level4: 0,
    level3: 0,
    level2: 0,
    level1: 0,
    belowLevel1: 0,
  };

  for (const county of counties) {
    if (!hasValidWageThresholds(county)) continue;
    summary.totalCounties += 1;
    const level = getWageLevel(salary, county);
    if (level === 4) summary.level4 += 1;
    else if (level === 3) summary.level3 += 1;
    else if (level === 2) summary.level2 += 1;
    else if (level === 1) summary.level1 += 1;
    else summary.belowLevel1 += 1;
  }

  return summary;
}

/**
 * Filters a single employer SOC option strictly by `selectedYears` (empty = all years)
 * and computes filing counts + year labels for only the selected years.
 */
export function scopeEmployerSocOption(
  option: EmployerSocOption,
  selectedYears: number[]
): ScopedSocOption | null {
  const validOptionYears = option.y.filter((year) => Number.isFinite(year));

  if (selectedYears.length === 0) {
    return {
      ...option,
      scopedFilings: option.n,
      scopedYears: [...validOptionYears].sort((a, b) => b - a),
    };
  }

  const selectedSet = new Set(selectedYears);
  const matchingYears = validOptionYears.filter((year) => {
    if (!selectedSet.has(year)) return false;
    if (!option.yc) return true;
    return (option.yc[String(year)] ?? 0) > 0;
  });

  if (matchingYears.length === 0) return null;

  const scopedFilings = option.yc
    ? matchingYears.reduce((sum, year) => sum + (option.yc?.[String(year)] ?? 0), 0)
    : option.n;

  return {
    ...option,
    scopedFilings,
    scopedYears: [...matchingYears].sort((a, b) => b - a),
  };
}

/**
 * Aggregates historical LCA filing counts by year (sorted descending: newest FY first)
 * for either an entire company (`jobTitle === "all"`) or a single job title.
 */
export function getEmployerYearlyTrend(
  companyData: Record<string, EmployerSocOption[]>,
  years: number[],
  jobTitle: string = "all"
): YearlyTrendPoint[] {
  const sortedYears = [...years].filter((year) => Number.isFinite(year)).sort((a, b) => b - a);
  const countsByYear = new Map<number, number>(sortedYears.map((year) => [year, 0]));

  const entries =
    jobTitle && jobTitle !== "all"
      ? companyData[jobTitle]
        ? [companyData[jobTitle]]
        : []
      : Object.values(companyData);

  for (const options of entries) {
    for (const option of options) {
      for (const year of sortedYears) {
        if (option.yc) {
          countsByYear.set(year, (countsByYear.get(year) ?? 0) + (option.yc[String(year)] ?? 0));
        } else if (option.y.includes(year) && option.y.length === 1) {
          countsByYear.set(year, (countsByYear.get(year) ?? 0) + option.n);
        }
      }
    }
  }

  return sortedYears.map((year) => ({
    year,
    filings: countsByYear.get(year) ?? 0,
  }));
}
