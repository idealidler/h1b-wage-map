import type { FaqItem } from "./federalRegisterFaq.ts";

/**
 * Pure TypeScript simulation engine for the H-1B Weighted Lottery Odds,
 * Pool-Compression & Fallback Pathway Simulator.
 *
 * Zero DOM/browser globals so unit tests execute directly under
 * `node --experimental-strip-types --test src/lib/*.test.ts`.
 *
 * Baseline calibration source:
 * DHS Final Rule, 90 FR 60864 (FR Doc. 2025-23853, Exhibit ER29DE25.021),
 * estimating unique-beneficiary selection probabilities under weighted selection:
 *   Level I (1×):   15.29%
 *   Level II (2×):  30.58%
 *   Level III (3×): 45.87%
 *   Level IV (4×):  61.16%
 *   Prior uniform random baseline: 29.59%
 */

export const LOTTERY_SIMULATOR_PATH = "/lottery-odds-simulator";

export const DHS_BASELINE_SINGLE_ENTRY_ODDS = 0.1529;
export const DHS_UNIFORM_BASELINE_ODDS = 0.2959;
export const REGULAR_CAP_SLOTS = 65_000;
export const MASTERS_CAP_SLOTS = 20_000;
export const TOTAL_CAP_SLOTS = REGULAR_CAP_SLOTS + MASTERS_CAP_SLOTS;

export const DEFAULT_MASTERS_SHARE = 0.45;
export const MIN_MASTERS_SHARE = 0.3;
export const MAX_MASTERS_SHARE = 0.65;

export const MIN_POOL_COMPRESSION_PCT = -25;
export const MAX_POOL_COMPRESSION_PCT = 50;

export const MIN_ATTEMPTS = 1;
export const MAX_ATTEMPTS = 5;

export type WageTier = 1 | 2 | 3 | 4;
export type CapTrack = "blended" | "regular" | "masters";

export interface SimulatorParams {
  wageLevel: WageTier;
  capTrack: CapTrack;
  attempts: number;
  /** Percentage change in total weighted pool entries (positive = pool shrinks, higher odds per entry). */
  poolCompressionPct: number;
  /** Estimated share of beneficiaries eligible for the 20,000 U.S. Master's cap exemption (0.30–0.65). */
  mastersShare: number;
  /** Optional override for baseline single-entry odds (0.05–0.40). Defaults to DHS 0.1529. */
  baselineSingleEntryOdds: number;
  /** Optional projected Feb 2027 wage tier (0 means falls below Level I). */
  projectedLevel: 0 | 1 | 2 | 3 | 4 | null;
}

export interface TierOddsBreakdown {
  wageLevel: WageTier;
  entries: WageTier;
  /** DHS baseline blended probability at 0% pool compression (matches FR Doc. 2025-23853). */
  dhsBaselineOdds: number;
  /** Modeled single-year regular-cap-only selection probability (65k pool). */
  regularCapOdds: number;
  /** Modeled single-year U.S. Master's cap two-stage probability (65k + 20k pools). */
  mastersCapOdds: number;
  /** Modeled single-year probability using the DHS blended pool approximation. */
  blendedOdds: number;
  /** Active selected single-year probability matching `capTrack`. */
  selectedSingleYearOdds: number;
  /** Probability of being selected at least once across `attempts` independent seasons. */
  cumulativeOdds: number;
  /** Probability of NOT being selected in any of the `attempts` seasons. */
  missAllOdds: number;
  /** Percentage-point delta vs. DHS baseline at 0% compression for this tier. */
  deltaVsDhsBaselinePts: number;
}

export interface TierDowngradeImpact {
  fromLevel: WageTier;
  toLevel: 0 | 1 | 2 | 3 | 4;
  entriesDelta: number;
  /** Single-year odds at baseline 0% compression using the old tier. */
  fromOddsBaseline: number;
  /** Single-year odds under the current pool compression using the projected tier. */
  toOddsCompressed: number;
  /**
   * Percentage reduction in total weighted entries required so the downgraded
   * tier achieves the same single-year odds as the old tier at baseline compression.
   * Returns 100 when `toLevel === 0` (below Level I, cannot enter lottery).
   */
  breakEvenPoolCompressionPct: number;
  /** Net percentage-point shift (projected compressed − original baseline). */
  netDeltaPts: number;
}

export const POOL_COMPRESSION_PRESETS = [
  { label: "Pool grows (+15%)", shortLabel: "+15% larger", value: -15, note: "More high-wage registrations" },
  { label: "DHS Baseline (0%)", shortLabel: "Baseline 0%", value: 0, note: "FR Doc. 2025-23853 exhibit" },
  { label: "Moderate drop (−15%)", shortLabel: "−15% smaller", value: 15, note: "Some Level I roles drop out" },
  { label: "Heavy drop (−30%)", shortLabel: "−30% smaller", value: 30, note: "Steep Feb 2027 floor shock" },
] as const;

export const ATTEMPT_PRESETS = [
  { label: "1 lottery", attempts: 1, note: "Single cap season" },
  { label: "2 lotteries", attempts: 2, note: "Standard OPT / backup window" },
  { label: "3 lotteries", attempts: 3, note: "Full STEM OPT (36 mo)" },
] as const;

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Calculates single-year odds across all cap tracks for a given wage tier (1–4)
 * under pool compression `poolCompressionPct` (positive = fewer total weighted entries).
 */
export function calculateTierOdds(
  wageLevel: WageTier,
  params: Pick<
    SimulatorParams,
    "capTrack" | "attempts" | "poolCompressionPct" | "mastersShare" | "baselineSingleEntryOdds"
  >
): TierOddsBreakdown {
  const compressionPct = clampNumber(
    params.poolCompressionPct,
    MIN_POOL_COMPRESSION_PCT,
    MAX_POOL_COMPRESSION_PCT
  );
  const mastersShare = clampNumber(params.mastersShare, MIN_MASTERS_SHARE, MAX_MASTERS_SHARE);
  const baseSingle = clampNumber(params.baselineSingleEntryOdds, 0.05, 0.4);
  const attempts = Math.round(clampNumber(params.attempts, MIN_ATTEMPTS, MAX_ATTEMPTS));

  // Weighted pool factor: if pool shrinks by 20% (compressionPct = 20), factor = 1 / 0.80 = 1.25×
  const poolScale = 1 / (1 - compressionPct / 100);
  const scaledSingleEntry = baseSingle * poolScale;

  // Stage 1: Regular Cap (65,000 / 85,000 of statutory cap selections)
  const regularShare = REGULAR_CAP_SLOTS / TOTAL_CAP_SLOTS;
  const mastersCapShare = MASTERS_CAP_SLOTS / TOTAL_CAP_SLOTS;

  // Average tickets per unique beneficiary implied by DHS baseline (0.2959 / 0.1529 ≈ 1.935)
  const impliedAvgSelectionRate = clampNumber(
    DHS_UNIFORM_BASELINE_ODDS * (baseSingle / DHS_BASELINE_SINGLE_ENTRY_ODDS) * poolScale,
    0.05,
    0.95
  );

  // Regular-cap single-ticket rate (first draw open to all unique beneficiaries)
  const r1 = scaledSingleEntry * regularShare;
  const avgRegularSelectRate = clampNumber(impliedAvgSelectionRate * regularShare, 0.01, 0.95);

  // Stage 2: U.S. Master's Cap second draw for unselected advanced-degree beneficiaries
  // Calibrated to conserve the statutory 20k / 85k selection ratio given `mastersShare`.
  const r2 = (scaledSingleEntry * mastersCapShare) / (mastersShare * (1 - avgRegularSelectRate));

  const dhsBaselineOdds = clampNumber(wageLevel * baseSingle, 0, 0.99);
  const blendedOdds = clampNumber(wageLevel * scaledSingleEntry, 0, 0.99);
  const regularCapOdds = clampNumber(wageLevel * r1, 0, 0.99);
  const mastersStage2Odds = clampNumber(wageLevel * r2, 0, 0.99);
  const mastersCapOdds = clampNumber(
    regularCapOdds + (1 - regularCapOdds) * mastersStage2Odds,
    0,
    0.99
  );

  const selectedSingleYearOdds =
    params.capTrack === "regular"
      ? regularCapOdds
      : params.capTrack === "masters"
        ? mastersCapOdds
        : blendedOdds;

  const missAllOdds = Math.pow(1 - selectedSingleYearOdds, attempts);
  const cumulativeOdds = 1 - missAllOdds;

  return {
    wageLevel,
    entries: wageLevel,
    dhsBaselineOdds,
    regularCapOdds,
    mastersCapOdds,
    blendedOdds,
    selectedSingleYearOdds,
    cumulativeOdds,
    missAllOdds,
    deltaVsDhsBaselinePts: (selectedSingleYearOdds - dhsBaselineOdds) * 100,
  };
}

/**
 * Computes the break-even pool compression required when a salary's wage level
 * drops under the Feb 9, 2027 prevailing wage thresholds.
 */
export function calculateDowngradeImpact(
  fromLevel: WageTier,
  toLevel: 0 | 1 | 2 | 3 | 4,
  params: Pick<
    SimulatorParams,
    "capTrack" | "attempts" | "poolCompressionPct" | "mastersShare" | "baselineSingleEntryOdds"
  >
): TierDowngradeImpact {
  const fromBaseline = calculateTierOdds(fromLevel, {
    ...params,
    poolCompressionPct: 0,
  }).selectedSingleYearOdds;

  if (toLevel === 0) {
    return {
      fromLevel,
      toLevel: 0,
      entriesDelta: -fromLevel,
      fromOddsBaseline: fromBaseline,
      toOddsCompressed: 0,
      breakEvenPoolCompressionPct: 100,
      netDeltaPts: -fromBaseline * 100,
    };
  }

  const toCompressed = calculateTierOdds(toLevel, params).selectedSingleYearOdds;

  // Under ticket-proportional selection, odds stay equal when (1 - d) = k_new / k_old
  const breakEvenPoolCompressionPct =
    toLevel >= fromLevel ? 0 : Math.round((1 - toLevel / fromLevel) * 1000) / 10;

  return {
    fromLevel,
    toLevel,
    entriesDelta: toLevel - fromLevel,
    fromOddsBaseline: fromBaseline,
    toOddsCompressed: toCompressed,
    breakEvenPoolCompressionPct,
    netDeltaPts: (toCompressed - fromBaseline) * 100,
  };
}

export function formatPercent(probability: number, decimals = 1): string {
  if (!Number.isFinite(probability)) return "0%";
  const pct = clampNumber(probability * 100, 0, 100);
  return `${pct.toFixed(decimals)}%`;
}

export function formatSignedPoints(points: number, decimals = 1): string {
  if (!Number.isFinite(points)) return "0.0 pts";
  const rounded = Math.round(points * Math.pow(10, decimals)) / Math.pow(10, decimals);
  if (Object.is(rounded, -0) || rounded === 0) return `0.${"0".repeat(decimals)} pts`;
  return `${rounded > 0 ? "+" : ""}${rounded.toFixed(decimals)} pts`;
}

/** Parses optional URL parameters passed from WageMap or shared links safely. */
export function parseSimulatorQueryParams(raw: {
  level?: string | null;
  projectedLevel?: string | null;
  cap?: string | null;
  attempts?: string | null;
  compression?: string | null;
  mastersShare?: string | null;
}): Partial<SimulatorParams> {
  const result: Partial<SimulatorParams> = {};

  if (raw.level) {
    const parsed = Number.parseInt(raw.level, 10);
    if (parsed >= 1 && parsed <= 4) result.wageLevel = parsed as WageTier;
  }

  if (raw.projectedLevel !== undefined && raw.projectedLevel !== null && raw.projectedLevel !== "") {
    const parsed = Number.parseInt(raw.projectedLevel, 10);
    if (parsed >= 0 && parsed <= 4) result.projectedLevel = parsed as 0 | 1 | 2 | 3 | 4;
  }

  if (raw.cap === "regular" || raw.cap === "masters" || raw.cap === "blended") {
    result.capTrack = raw.cap;
  }

  if (raw.attempts) {
    const parsed = Number.parseInt(raw.attempts, 10);
    if (Number.isFinite(parsed) && parsed >= MIN_ATTEMPTS && parsed <= MAX_ATTEMPTS) {
      result.attempts = parsed;
    }
  }

  if (raw.compression) {
    const parsed = Number.parseFloat(raw.compression);
    if (Number.isFinite(parsed)) {
      result.poolCompressionPct = Math.round(
        clampNumber(parsed, MIN_POOL_COMPRESSION_PCT, MAX_POOL_COMPRESSION_PCT)
      );
    }
  }

  if (raw.mastersShare) {
    const parsed = Number.parseFloat(raw.mastersShare);
    if (Number.isFinite(parsed)) {
      const normalized = parsed > 1 ? parsed / 100 : parsed;
      result.mastersShare = Math.round(clampNumber(normalized, MIN_MASTERS_SHARE, MAX_MASTERS_SHARE) * 100) / 100;
    }
  }

  return result;
}

/* ==========================================================================
 * Deterministic Rule-Based Fallback Pathway Triage (NOT legal advice)
 * ========================================================================== */

export interface PathwayProfile {
  capExemptEmployer: boolean;
  advancedDegree: boolean;
  researchOrAwards: boolean;
  multinationalAbroad: boolean;
  treatyCitizen: boolean;
  lowOptRunway: boolean;
}

export type PathwayFit = "strong" | "explore" | "conditional";

export interface PathwayRecommendation {
  id: string;
  name: string;
  category: "Nonimmigrant Work Visa" | "Self-Petition Green Card" | "Cap-Exempt Strategy" | "Optimization";
  fit: PathwayFit;
  fitLabel: string;
  selfPetition: boolean;
  feb2027RuleImpact: string;
  whyItFits: string;
  keyCriteria: string[];
  riskOrCaveat: string;
  counselQuestions: string[];
  internalLink?: { label: string; href: string };
}

export function evaluateFallbackPathways(
  profile: PathwayProfile,
  wageLevel: WageTier,
  cumulativeOdds: number
): PathwayRecommendation[] {
  const pathways: PathwayRecommendation[] = [];

  // 1. Wage Tier / Location Upgrade (always relevant for L1–L3)
  if (wageLevel < 4) {
    pathways.push({
      id: "wage-tier-upgrade",
      name: "Target a Higher Wage Tier or County",
      category: "Optimization",
      fit: wageLevel <= 2 || cumulativeOdds < 0.65 ? "strong" : "explore",
      fitLabel: wageLevel <= 2 ? "High leverage" : "Worth checking",
      selfPetition: false,
      feb2027RuleImpact: "Directly impacted — Feb 9, 2027 raises cutoffs to 34th–88th percentiles.",
      whyItFits: `Moving from Level ${wageLevel} (${wageLevel}×) to Level ${wageLevel + 1} (${wageLevel + 1}×) increases your weighted lottery entries by ${Math.round(((wageLevel + 1) / wageLevel - 1) * 100)}%.`,
      keyCriteria: [
        "Higher guaranteed annual base pay (bonuses and equity typically excluded)",
        "Relocating to a lower-threshold county if remote/hybrid worksite rules allow",
        "Confirming accurate SOC code duties match your actual job description",
      ],
      riskOrCaveat:
        "If multiple worksites or a salary range are listed at registration, USCIS uses the lowest qualifying tier and bottom of the salary range.",
      counselQuestions: [
        "Does our internal job description support the SOC code we plan to register under?",
        "Would a different worksite or base-pay adjustment change our registration wage level?",
      ],
      internalLink: { label: "Compare counties on Wage Map", href: "/" },
    });
  }

  // 2. Cap-Exempt H-1B
  pathways.push({
    id: "cap-exempt-h1b",
    name: "Cap-Exempt H-1B (University / Nonprofit Research)",
    category: "Cap-Exempt Strategy",
    fit: profile.capExemptEmployer ? "strong" : "explore",
    fitLabel: profile.capExemptEmployer ? "Strong signal" : "Worth exploring",
    selfPetition: false,
    feb2027RuleImpact: "Exempt from the lottery; still subject to prevailing wages (often ACWIA tables).",
    whyItFits: profile.capExemptEmployer
      ? "Working for a university, affiliated nonprofit hospital, or nonprofit/government research organization bypasses the annual cap lottery completely."
      : "Even if your current employer is cap-subject, switching to (or holding concurrent employment with) a qualifying research/university entity removes lottery risk.",
    keyCriteria: [
      "U.S. institution of higher education, affiliated nonprofit, or qualifying research org",
      "Filed year-round with no March lottery registration",
      "Can potentially hold concurrent cap-exempt + private-sector H-1B work",
    ],
    riskOrCaveat:
      "Moving from a cap-exempt H-1B directly to a cap-subject private company still requires being selected in the cap lottery unless you qualify for concurrent status or another visa.",
    counselQuestions: [
      "Does this nonprofit or hospital qualify as cap-exempt by affiliation?",
      "Could a part-time concurrent cap-exempt role lawfully bridge me to next year's cap?",
    ],
  });

  // 3. EB-2 NIW (Self-Petition Green Card)
  const niwStrong = profile.advancedDegree && (profile.researchOrAwards || cumulativeOdds < 0.65);
  pathways.push({
    id: "eb2-niw",
    name: "EB-2 NIW (National Interest Waiver)",
    category: "Self-Petition Green Card",
    fit: niwStrong ? "strong" : profile.advancedDegree ? "explore" : "conditional",
    fitLabel: niwStrong ? "Strong signal" : profile.advancedDegree ? "Worth exploring" : "Needs evidence",
    selfPetition: true,
    feb2027RuleImpact: "Bypasses PERM prevailing wage (ETA-9141) and the Feb 9, 2027 wage rule entirely.",
    whyItFits: profile.advancedDegree
      ? "Your advanced degree satisfies the baseline EB-2 requirement without needing employer sponsorship or a PERM labor market test."
      : "Requires either an advanced degree or proof of exceptional ability in your field, plus a clear national-interest endeavor under Matter of Dhanasar.",
    keyCriteria: [
      "Proposed endeavor has substantial merit and national importance",
      "Well-positioned to advance the endeavor (track record, publications, patents, product impact)",
      "Waiving the job-offer/PERM requirement benefits the U.S.",
    ],
    riskOrCaveat:
      "NIW does NOT grant independent work authorization until your priority date is current to file Form I-485—for backlogged countries (India/China), it serves mainly as a long-term green-card anchor, not an immediate OPT replacement.",
    counselQuestions: [
      "Does my current work history or startup/research endeavor satisfy all three Dhanasar prongs?",
      "If my country is backlogged, how should NIW pair with a temporary work visa (O-1, L-1, or H-1B)?",
    ],
  });

  // 4. O-1A (Extraordinary Ability Work Visa)
  pathways.push({
    id: "o1a",
    name: "O-1A (Extraordinary Ability Work Visa)",
    category: "Nonimmigrant Work Visa",
    fit: profile.researchOrAwards ? "strong" : profile.advancedDegree ? "explore" : "conditional",
    fitLabel: profile.researchOrAwards ? "Strong signal" : profile.advancedDegree ? "Worth exploring" : "Needs evidence",
    selfPetition: false,
    feb2027RuleImpact: "No lottery and no DOL LCA prevailing wage floor (exempt from Feb 9, 2027 rule).",
    whyItFits: profile.researchOrAwards
      ? "Publications, citations, awards, press, patents, or critical leadership roles map directly to the 8 USCIS O-1A evidentiary criteria (need 3+)."
      : "Increasingly used by startup founders, engineers, and researchers who can document original contributions, high compensation, or judging/media recognition.",
    keyCriteria: [
      "Meet at least 3 of 8 criteria (awards, press, judging, original contributions, critical role, high salary, authorship, memberships)",
      "Requires a U.S. employer or agent petitioner (founder-owned entity possible with proper structure)",
      "No annual cap, renewable indefinitely in 1-year increments after initial 3 years",
    ],
    riskOrCaveat:
      "Evidentiary preparation is intensive (typically 2–4 months to build letters and exhibits). High base salary alone can satisfy one criterion, not all three.",
    counselQuestions: [
      "Which 3–4 O-1A criteria am I strongest on today—and what evidence gap should I close in 6 months?",
      "Can an O-1A be filed with premium processing before my OPT expiration?",
    ],
  });

  // 5. EB-1A (Self-Petition Green Card)
  pathways.push({
    id: "eb1a",
    name: "EB-1A (Extraordinary Ability Green Card)",
    category: "Self-Petition Green Card",
    fit: profile.researchOrAwards && profile.advancedDegree ? "explore" : "conditional",
    fitLabel: profile.researchOrAwards && profile.advancedDegree ? "Worth exploring" : "High bar",
    selfPetition: true,
    feb2027RuleImpact: "No PERM prevailing wage requirement; unaffected by Feb 9, 2027 DOL floors.",
    whyItFits:
      "A faster green-card track than EB-2 for top performers with sustained national or international acclaim (often significantly shorter queues than EB-2/EB-3 for backlogged countries).",
    keyCriteria: [
      "Meet at least 3 of 10 statutory criteria + final merits determination",
      "Sustained acclaim and top-of-field standing (higher bar than O-1A)",
      "Self-petitionable without employer sponsorship",
    ],
    riskOrCaveat:
      "USCIS applies strict 'final merits' scrutiny beyond simply counting 3 criteria. Often staged after building a strong O-1A or EB-2 NIW profile.",
    counselQuestions: [
      "Is my profile ready for EB-1A now, or is O-1A / EB-2 NIW a safer stepping stone?",
    ],
  });

  // 6. L-1A / L-1B (Intracompany Transferee)
  pathways.push({
    id: "l1",
    name: "L-1A / L-1B (Intracompany Transfer)",
    category: "Nonimmigrant Work Visa",
    fit: profile.multinationalAbroad ? "strong" : "conditional",
    fitLabel: profile.multinationalAbroad ? "Strong signal" : "Requires foreign role",
    selfPetition: false,
    feb2027RuleImpact: "No lottery and no DOL prevailing wage floor (exempt from Feb 9, 2027 rule).",
    whyItFits: profile.multinationalAbroad
      ? "Having 1+ continuous year with a qualifying foreign office in the last 3 years unlocks an uncapped transfer back to the U.S. parent, subsidiary, or affiliate."
      : "If your employer has offices in Canada, the UK, India, or Europe, working abroad for 1 continuous year can establish L-1 eligibility as a structured fallback.",
    keyCriteria: [
      "At least 1 continuous year of full-time work abroad with a qualifying related entity within the last 3 years",
      "Managerial/executive (L-1A, max 7 yrs) or specialized knowledge (L-1B, max 5 yrs)",
      "No annual cap or lottery registration",
    ],
    riskOrCaveat:
      "Tied directly to the sponsoring company; does not allow easy employer transfers like H-1B.",
    counselQuestions: [
      "If I relocate to our foreign office for 12 months, does my role qualify for L-1A or L-1B?",
      "Could L-1A later support an EB-1C multinational manager green card?",
    ],
  });

  // 7. Treaty Work Visas (TN / E-3 / H-1B1)
  pathways.push({
    id: "treaty",
    name: "TN / E-3 / H-1B1 (Country-Specific Work Visas)",
    category: "Nonimmigrant Work Visa",
    fit: profile.treatyCitizen ? "strong" : "conditional",
    fitLabel: profile.treatyCitizen ? "Strong signal" : "Citizenship-gated",
    selfPetition: false,
    feb2027RuleImpact: "E-3 & H-1B1 use LCAs (affected Feb 9, 2027); TN has no DOL LCA requirement.",
    whyItFits: profile.treatyCitizen
      ? "Citizens of Canada, Mexico (TN), Australia (E-3), Chile, or Singapore (H-1B1) have dedicated, non-lottery specialty work visa pathways."
      : "Only available to citizens of Canada, Mexico, Australia, Chile, or Singapore.",
    keyCriteria: [
      "TN: Canadian/Mexican citizens in listed USMCA professions (no lottery, no LCA)",
      "E-3: Australian citizens (dedicated 10,500 cap, renewable, requires LCA)",
      "H-1B1: Chilean/Singaporean citizens (dedicated cap set-aside, requires LCA)",
    ],
    riskOrCaveat:
      "TN, E-3, and H-1B1 are nonimmigrant-intent visas—discuss green-card filing timing carefully with counsel before submitting Form I-140 or I-485.",
    counselQuestions: [
      "Does my role qualify cleanly under a USMCA TN profession or E-3/H-1B1 specialty occupation?",
      "How does filing a green card affect future renewals or international travel?",
    ],
  });

  const order: Record<PathwayFit, number> = { strong: 0, explore: 1, conditional: 2 };
  return pathways.sort((a, b) => order[a.fit] - order[b.fit]);
}

export const LOTTERY_SIMULATOR_FAQ: FaqItem[] = [
  {
    q: "Where do the baseline 15.29%–61.16% H-1B odds come from?",
    a: "They come directly from DHS's Final Rule on the Weighted Selection Process (90 FR 60864, FR Doc. 2025-23853, Exhibit ER29DE25.021), which estimated unique-beneficiary selection rates of 15.29% (Level I, 1×), 30.58% (Level II, 2×), 45.87% (Level III, 3×), and 61.16% (Level IV, 4×), compared with 29.59% under the prior random lottery.",
  },
  {
    q: "How does the 'Pool Compression' slider work?",
    a: "On February 9, 2027, DOL raises OEWS prevailing wage thresholds from the 17th–67th percentiles to the 34th–88th percentiles (FR Doc. 2026-25225). That creates two offsetting effects: your own salary may drop to a lower tier (fewer entries), while total weighted entries across the entire registration pool may shrink if fewer lower-wage offers qualify. Positive pool compression values model a smaller total ticket pool—raising the odds per remaining entry.",
  },
  {
    q: "Why does the U.S. Master's Cap toggle say 'modeled'?",
    a: "USCIS does not publish separate official FY 2027/FY 2028 selection odds broken down by both wage level and Master's degree status. Our simulator models the statutory two-stage process (first the 65,000 Regular Cap pool, then the 20,000 Master's exemption for unselected advanced-degree beneficiaries) calibrated to conserve the DHS overall baseline. You can adjust the Master's pool share assumption (30%–65%) inside Advanced Model Assumptions.",
  },
  {
    q: "If my salary drops from Level II to Level I on Feb 9, 2027, could a smaller pool save my odds?",
    a: "Only if total weighted entries in the entire national pool drop by 50% (halving the competition for every remaining ticket). If the pool shrinks by a more modest 15%–30%, your odds per entry improve modestly—but typically not enough to offset losing half your weighted entries.",
  },
  {
    q: "How are 2-year and 3-year cumulative odds calculated?",
    a: "Cumulative probability assumes independent draws across seasons: 1 − (1 − p)^n, where p is your single-year selection probability and n is the number of cap seasons (e.g., 3 seasons for full STEM OPT). Real-world multi-year odds will change each year if total registrations, your wage level, or federal rules shift.",
  },
  {
    q: "Does this simulator guarantee selection or replace an immigration attorney?",
    a: "No. All percentages are mathematical estimates based on published DHS assumptions and user-controlled scenarios. Likewise, the fallback pathway triage is an educational checklist—not legal advice. Always verify case eligibility and filing strategy with qualified immigration counsel.",
  },
];
