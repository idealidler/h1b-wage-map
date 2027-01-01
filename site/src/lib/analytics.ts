export type AnalyticsEventName =
  | "county_selected"
  | "employer_to_map_jump"
  | "share_link_copied"
  | "compare_csv_exported"
  | "wage_rule_cta_clicked"
  | "simulator_to_map_jump"
  | "map_load_error";

export type AnalyticsEventParams = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

const GA_ID_PATTERN = /^G-[A-Z0-9]+$/i;

export function normalizeGaMeasurementId(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed || !GA_ID_PATTERN.test(trimmed)) return null;
  return trimmed;
}

export function normalizeCfWebAnalyticsToken(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed || trimmed.length < 16) return null;
  return trimmed;
}

export function bucketAnnualSalary(annualSalary: number | null | undefined): string {
  if (annualSalary == null || !Number.isFinite(annualSalary) || annualSalary <= 0) {
    return "unset";
  }
  if (annualSalary < 80_000) return "under_80k";
  if (annualSalary < 100_000) return "80k_99k";
  if (annualSalary < 130_000) return "100k_129k";
  if (annualSalary < 160_000) return "130k_159k";
  if (annualSalary < 200_000) return "160k_199k";
  if (annualSalary < 250_000) return "200k_249k";
  return "250k_plus";
}

function sanitizeParams(params: AnalyticsEventParams): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) clean[key] = value;
  }
  return clean;
}

/**
 * Send a typed GA4 custom event.
 * No-ops safely during SSR, when GA4 is not configured, or when blocked by ad blockers.
 * Cloudflare Web Analytics is intentionally NOT called here (it does not support custom events).
 */
export function trackEvent(name: AnalyticsEventName, params: AnalyticsEventParams = {}): boolean {
  if (typeof window === "undefined" || typeof window.gtag !== "function") {
    return false;
  }
  window.gtag("event", name, sanitizeParams(params));
  return true;
}
