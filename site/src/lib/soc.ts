export const DEFAULT_SOC_CODE = "15-1252.00";
export const DEFAULT_JOB_TITLE = "Software Developers";
export const DEFAULT_SALARY = 120000;

export interface WageThresholds {
  l1: number;
  l2: number;
  l3: number;
  l4: number;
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

/** Determines the highest OEWS wage level (1–4) satisfied by `salary`, or 0 if below Level 1. */
export function getWageLevel(salary: number, thresholds: WageThresholds): 0 | 1 | 2 | 3 | 4 {
  if (!Number.isFinite(salary) || salary <= 0) return 0;
  if (salary >= thresholds.l4) return 4;
  if (salary >= thresholds.l3) return 3;
  if (salary >= thresholds.l2) return 2;
  if (salary >= thresholds.l1) return 1;
  return 0;
}
