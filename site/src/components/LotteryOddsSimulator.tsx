"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Compass,
  Info,
  MapPin,
  RotateCcw,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { WAGE_LEVEL_TOKENS, type WageLevelNumber } from "@/lib/designTokens";
import {
  ATTEMPT_PRESETS,
  DEFAULT_MASTERS_SHARE,
  DHS_BASELINE_SINGLE_ENTRY_ODDS,
  DHS_UNIFORM_BASELINE_ODDS,
  MAX_ATTEMPTS,
  MAX_MASTERS_SHARE,
  MAX_POOL_COMPRESSION_PCT,
  MIN_ATTEMPTS,
  MIN_MASTERS_SHARE,
  MIN_POOL_COMPRESSION_PCT,
  POOL_COMPRESSION_PRESETS,
  calculateDowngradeImpact,
  calculateTierOdds,
  evaluateFallbackPathways,
  formatPercent,
  formatSignedPoints,
  parseSimulatorQueryParams,
  type CapTrack,
  type PathwayFit,
  type PathwayProfile,
  type WageTier,
} from "@/lib/lotterySimulator";
import { WAGE_RULE_2027_FEDERAL_REGISTER_URL } from "@/lib/wageRule2027";
import { FEDERAL_REGISTER_RULE_URL } from "@/lib/federalRegisterFaq";

interface ContextFromMap {
  soc: string | null;
  salary: string | null;
  state: string | null;
  fips: string | null;
  county: string | null;
}

interface SimulatorUrlPayload {
  queryString: string;
  level: string | null;
  projectedLevel: string | null;
  cap: string | null;
  attempts: string | null;
  compression: string | null;
  mastersShare: string | null;
  soc: string | null;
  salary: string | null;
  state: string | null;
  fips: string | null;
  county: string | null;
}

/**
 * Isolated leaf reading useSearchParams() inside <Suspense fallback={null}>
 * so /lottery-odds-simulator statically pre-renders cleanly under output: "export".
 */
function SimulatorUrlSync({ onSync }: { onSync: (payload: SimulatorUrlPayload) => void }) {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();

  useEffect(() => {
    onSync({
      queryString,
      level: searchParams.get("level"),
      projectedLevel: searchParams.get("projectedLevel"),
      cap: searchParams.get("cap"),
      attempts: searchParams.get("attempts"),
      compression: searchParams.get("compression"),
      mastersShare: searchParams.get("mastersShare"),
      soc: searchParams.get("soc"),
      salary: searchParams.get("salary"),
      state: searchParams.get("state"),
      fips: searchParams.get("fips"),
      county: searchParams.get("county"),
    });
  }, [onSync, queryString, searchParams]);

  return null;
}

function getTierSoftBadgeClass(level: WageLevelNumber): string {
  if (level === 4) return "badge-l4";
  if (level === 3) return "badge-l3";
  if (level === 2) return "badge-l2";
  return "badge-l1";
}

function getFitBadgeClass(fit: PathwayFit): string {
  if (fit === "strong") return "badge-success";
  if (fit === "explore") return "badge-primary";
  return "badge-neutral";
}

const CAP_TRACK_OPTIONS: { value: CapTrack; label: string; shortLabel: string; description: string }[] = [
  {
    value: "blended",
    label: "DHS Blended Baseline",
    shortLabel: "Blended (DHS)",
    description: "Matches FR Doc. 2025-23853 overall odds (15.29%–61.16% at 0% compression).",
  },
  {
    value: "regular",
    label: "Regular Cap Only (65,000)",
    shortLabel: "Regular 65k",
    description: "Modeled first-stage draw without the U.S. Master's exemption.",
  },
  {
    value: "masters",
    label: "U.S. Master's Cap (65k + 20k)",
    shortLabel: "Master's Cap",
    description: "Modeled two-stage draw: regular pool plus advanced-degree second chance.",
  },
];

const PATHWAY_QUESTIONS: {
  key: keyof PathwayProfile;
  label: string;
  helper: string;
}[] = [
  {
    key: "advancedDegree",
    label: "Hold a Master's, PhD, or bachelor's + 5 yrs progressive experience",
    helper: "Baseline threshold commonly evaluated for EB-2 NIW.",
  },
  {
    key: "researchOrAwards",
    label: "Have publications, patents, awards, press, or critical leadership impact",
    helper: "Evidence areas used in O-1A, EB-1A, and EB-2 NIW reviews.",
  },
  {
    key: "capExemptEmployer",
    label: "Open to (or employed by) a university, nonprofit hospital, or research org",
    helper: "Potential eligibility for cap-exempt H-1B outside the annual lottery.",
  },
  {
    key: "multinationalAbroad",
    label: "Employer has foreign offices (or 1+ yr worked abroad in last 3 yrs)",
    helper: "Supports evaluating L-1A / L-1B intracompany transfer options.",
  },
  {
    key: "treatyCitizen",
    label: "Citizen of Canada, Mexico, Australia, Chile, or Singapore",
    helper: "Dedicated non-lottery pathways (TN, E-3, or H-1B1).",
  },
  {
    key: "lowOptRunway",
    label: "Have fewer than 18 months left on current OPT / STEM OPT / status",
    helper: "Prioritizes urgent timeline planning and parallel counsel review.",
  },
];

const DEFAULT_PROFILE: PathwayProfile = {
  advancedDegree: false,
  researchOrAwards: false,
  capExemptEmployer: false,
  multinationalAbroad: false,
  treatyCitizen: false,
  lowOptRunway: false,
};

export default function LotteryOddsSimulator() {
  const pathname = usePathname();
  const [wageLevel, setWageLevel] = useState<WageTier>(2);
  const [projectedLevel, setProjectedLevel] = useState<0 | 1 | 2 | 3 | 4 | null>(null);
  const [capTrack, setCapTrack] = useState<CapTrack>("blended");
  const [attempts, setAttempts] = useState<number>(3);
  const [poolCompressionPct, setPoolCompressionPct] = useState<number>(0);
  const [mastersShare, setMastersShare] = useState<number>(DEFAULT_MASTERS_SHARE);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [profile, setProfile] = useState<PathwayProfile>(DEFAULT_PROFILE);
  const [mapContext, setMapContext] = useState<ContextFromMap | null>(null);
  const [expandedPathwayId, setExpandedPathwayId] = useState<string | null>(null);

  const urlHydratedRef = useRef(false);
  const lastWrittenQueryRef = useRef<string | null>(null);

  const handleUrlSync = useCallback((payload: SimulatorUrlPayload) => {
    const isInitial = !urlHydratedRef.current;
    urlHydratedRef.current = true;
    if (!isInitial && payload.queryString === lastWrittenQueryRef.current) return;
    lastWrittenQueryRef.current = payload.queryString;
    if (isInitial && !payload.queryString) return;

    const parsed = parseSimulatorQueryParams({
      level: payload.level,
      projectedLevel: payload.projectedLevel,
      cap: payload.cap,
      attempts: payload.attempts,
      compression: payload.compression,
      mastersShare: payload.mastersShare,
    });

    window.setTimeout(() => {
      if (parsed.wageLevel !== undefined) setWageLevel(parsed.wageLevel);
      if (parsed.projectedLevel !== undefined) setProjectedLevel(parsed.projectedLevel);
      if (parsed.capTrack !== undefined) setCapTrack(parsed.capTrack);
      if (parsed.attempts !== undefined) setAttempts(parsed.attempts);
      if (parsed.poolCompressionPct !== undefined) setPoolCompressionPct(parsed.poolCompressionPct);
      if (parsed.mastersShare !== undefined) setMastersShare(parsed.mastersShare);

      if (payload.county || payload.soc || payload.salary || payload.fips) {
        setMapContext({
          soc: payload.soc,
          salary: payload.salary,
          state: payload.state,
          fips: payload.fips,
          county: payload.county,
        });
      }
    }, 0);
  }, []);

  // Keep shareable URL synced with simulator settings (preserving incoming map context until Reset)
  useEffect(() => {
    if (!urlHydratedRef.current) return;
    const params = new URLSearchParams(window.location.search.replace(/^\?/, ""));
    if (wageLevel !== 2) params.set("level", String(wageLevel));
    else params.delete("level");
    if (projectedLevel !== null) params.set("projectedLevel", String(projectedLevel));
    else params.delete("projectedLevel");
    if (capTrack !== "blended") params.set("cap", capTrack);
    else params.delete("cap");
    if (attempts !== 3) params.set("attempts", String(attempts));
    else params.delete("attempts");
    if (poolCompressionPct !== 0) params.set("compression", String(poolCompressionPct));
    else params.delete("compression");
    if (mastersShare !== DEFAULT_MASTERS_SHARE) {
      params.set("mastersShare", String(Math.round(mastersShare * 100)));
    } else {
      params.delete("mastersShare");
    }

    const nextQuery = params.toString();
    const currentQuery = window.location.search.replace(/^\?/, "");
    if (nextQuery !== currentQuery) {
      lastWrittenQueryRef.current = nextQuery;
      const nextUrl = nextQuery ? `${pathname}?${nextQuery}` : pathname;
      window.history.replaceState(window.history.state, "", nextUrl);
    }
  }, [attempts, capTrack, mastersShare, pathname, poolCompressionPct, projectedLevel, wageLevel]);

  const commonParams = useMemo(
    () => ({
      capTrack,
      attempts,
      poolCompressionPct,
      mastersShare,
      baselineSingleEntryOdds: DHS_BASELINE_SINGLE_ENTRY_ODDS,
    }),
    [attempts, capTrack, mastersShare, poolCompressionPct]
  );

  const allTierResults = useMemo(
    () => ([1, 2, 3, 4] as WageTier[]).map((tier) => calculateTierOdds(tier, commonParams)),
    [commonParams]
  );

  const activeTierResult = allTierResults[wageLevel - 1];

  const downgradeImpact = useMemo(() => {
    if (projectedLevel === null) return null;
    return calculateDowngradeImpact(wageLevel, projectedLevel, commonParams);
  }, [commonParams, projectedLevel, wageLevel]);

  // Precompute 1, 2, 3-attempt (and optional 4/5-attempt) cumulative values for the comparison table
  const comparisonRows = useMemo(
    () =>
      ([1, 2, 3, 4] as WageTier[]).map((tier) => {
        const y1 = calculateTierOdds(tier, { ...commonParams, attempts: 1 });
        const y2 = calculateTierOdds(tier, { ...commonParams, attempts: 2 });
        const y3 = calculateTierOdds(tier, { ...commonParams, attempts: 3 });
        const ySelected =
          attempts > 3 ? calculateTierOdds(tier, { ...commonParams, attempts }) : null;
        return {
          tier,
          y1: y1.selectedSingleYearOdds,
          y2: y2.cumulativeOdds,
          y3: y3.cumulativeOdds,
          ySelected: ySelected?.cumulativeOdds ?? null,
          dhsBase: y1.dhsBaselineOdds,
          deltaPts: y1.deltaVsDhsBaselinePts,
        };
      }),
    [attempts, commonParams]
  );

  const isIneligibleProjected = downgradeImpact?.toLevel === 0;

  const effectiveTierForPathways: WageTier =
    projectedLevel !== null && projectedLevel >= 1 && projectedLevel <= 4
      ? (projectedLevel as WageTier)
      : wageLevel;

  const pathways = useMemo(
    () =>
      evaluateFallbackPathways(
        profile,
        effectiveTierForPathways,
        downgradeImpact && downgradeImpact.toLevel === 0
          ? 0
          : activeTierResult.cumulativeOdds
      ),
    [activeTierResult.cumulativeOdds, downgradeImpact, effectiveTierForPathways, profile]
  );

  const nextTierResult = wageLevel < 4 ? allTierResults[wageLevel] : null;
  const parsedMapSalary =
    mapContext?.salary && /^\d+$/.test(mapContext.salary)
      ? Number.parseInt(mapContext.salary, 10)
      : null;

  const mapBackHref = useMemo(() => {
    if (!mapContext) return "/";
    const params = new URLSearchParams();
    if (mapContext.soc) params.set("soc", mapContext.soc);
    if (mapContext.salary) params.set("salary", mapContext.salary);
    if (mapContext.state) params.set("state", mapContext.state);
    if (mapContext.fips) params.set("fips", mapContext.fips);
    const qs = params.toString();
    return qs ? `/?${qs}#wage-map-section` : "/";
  }, [mapContext]);

  const handleReset = () => {
    setWageLevel(2);
    setProjectedLevel(null);
    setCapTrack("blended");
    setAttempts(3);
    setPoolCompressionPct(0);
    setMastersShare(DEFAULT_MASTERS_SHARE);
    setProfile(DEFAULT_PROFILE);
    setMapContext(null);
    setExpandedPathwayId(null);
    lastWrittenQueryRef.current = "";
    window.history.replaceState(window.history.state, "", pathname);
  };

  const toggleProfileFlag = (key: keyof PathwayProfile) => {
    setProfile((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeTrackMeta =
    CAP_TRACK_OPTIONS.find((opt) => opt.value === capTrack) ?? CAP_TRACK_OPTIONS[0];

  const compressionLabel =
    poolCompressionPct === 0
      ? "0% (DHS Baseline)"
      : poolCompressionPct > 0
        ? `−${poolCompressionPct}% smaller pool`
        : `+${Math.abs(poolCompressionPct)}% larger pool`;

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <Suspense fallback={null}>
        <SimulatorUrlSync onSync={handleUrlSync} />
      </Suspense>

      {/* Incoming WageMap Context Banner */}
      {mapContext && (
        <div className="alert alert-info items-center justify-between flex-col sm:flex-row gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-info-text" aria-hidden="true" />
            <p className="text-xs sm:text-sm text-text-primary leading-relaxed">
              <strong>Loaded from Wage Map:</strong>{" "}
              {mapContext.county ? `${mapContext.county}` : "Selected county"}
              {mapContext.soc ? (
                <>
                  {" "}· <span className="tabular-nums font-semibold">SOC {mapContext.soc}</span>
                </>
              ) : null}
              {parsedMapSalary && parsedMapSalary > 0 ? (
                <>
                  {" "}· <span className="tabular-nums font-semibold">${parsedMapSalary.toLocaleString()}</span> base pay
                </>
              ) : null}
              . Adjust scenarios below or return to the county map.
            </p>
          </div>
          <Link
            href={mapBackHref}
            prefetch={false}
            onClick={() =>
              trackEvent("simulator_to_map_jump", {
                soc_code: mapContext.soc ?? undefined,
                from_route: pathname,
              })
            }
            className="btn-secondary btn-sm whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Back to Wage Map
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Main Simulator Grid: Controls (left) + Live Results (right) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(320px,380px)_minmax(0,1fr)] lg:items-start">
        {/* Controls Panel */}
        <section
          aria-labelledby="sim-controls-heading"
          className="card-container p-5 space-y-5 lg:sticky lg:top-[calc(var(--nav-height)+1rem)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-brand-primary" aria-hidden="true" />
              <h2 id="sim-controls-heading" className="type-h4">
                Scenario Controls
              </h2>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="btn-tertiary btn-sm px-2"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>

          {/* 1. Wage Level Selector */}
          <fieldset className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <legend className="field-label mb-0">Your Wage Level (Baseline)</legend>
              <Link
                href={mapBackHref}
                prefetch={false}
                className="type-caption font-semibold text-brand-primary hover:underline"
              >
                Check on map →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {([1, 2, 3, 4] as WageTier[]).map((tier) => {
                const token = WAGE_LEVEL_TOKENS[tier];
                const isSelected = wageLevel === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setWageLevel(tier)}
                    className={`flex min-h-[46px] items-center justify-between rounded-[var(--radius-control)] border px-3 py-2 text-left transition-colors ${
                      isSelected
                        ? "border-brand-primary bg-brand-primary-muted ring-2 ring-[var(--color-focus-ring)]"
                        : "border-border bg-bg-surface hover:border-border-strong hover:bg-bg-main"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: token.graphic }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-semibold text-text-primary">
                        {token.label}
                      </span>
                    </span>
                    <span className="type-caption font-semibold text-text-secondary tabular-nums">
                      {tier}×
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 2. Cap Track */}
          <div className="space-y-1.5">
            <label htmlFor="sim-cap-track" className="field-label">
              Cap Pool Model
            </label>
            <select
              id="sim-cap-track"
              value={capTrack}
              onChange={(e) => setCapTrack(e.target.value as CapTrack)}
              className="select-field text-base sm:text-[15px]"
            >
              {CAP_TRACK_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="field-helper">{activeTrackMeta.description}</p>
          </div>

          {/* 3. Multi-Year Attempts */}
          <fieldset className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <legend className="field-label mb-0">Cap Seasons (Attempts)</legend>
              <span className="type-caption font-semibold text-text-primary tabular-nums">
                {attempts} {attempts === 1 ? "season" : "seasons"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {ATTEMPT_PRESETS.map((preset) => {
                const isSelected = attempts === preset.attempts;
                return (
                  <button
                    key={preset.attempts}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setAttempts(preset.attempts)}
                    className={`min-h-[40px] rounded-[var(--radius-control)] border px-2 py-1.5 text-center transition-colors ${
                      isSelected
                        ? "border-brand-primary bg-brand-primary-muted text-brand-primary-hover font-semibold"
                        : "border-border bg-bg-surface text-text-secondary hover:border-border-strong hover:text-text-primary"
                    }`}
                  >
                    <span className="block text-xs font-semibold tabular-nums">{preset.label}</span>
                  </button>
                );
              })}
            </div>
            <input
              type="range"
              aria-label="Number of lottery attempts"
              min={MIN_ATTEMPTS}
              max={MAX_ATTEMPTS}
              step={1}
              value={attempts}
              onChange={(e) => setAttempts(Number.parseInt(e.target.value, 10))}
              className="w-full accent-[var(--color-brand-primary)] cursor-pointer"
            />
            <div className="flex justify-between type-caption text-text-muted tabular-nums">
              <span>1 yr</span>
              <span>3 yrs (STEM OPT)</span>
              <span>5 yrs</span>
            </div>
          </fieldset>

          {/* 4. Pool Compression Slider */}
          <div className="space-y-2 border-t border-border pt-4">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="sim-pool-compression" className="field-label mb-0">
                Feb 2027 Pool Compression
              </label>
              <span className="type-caption font-semibold text-brand-primary tabular-nums whitespace-nowrap">
                {compressionLabel}
              </span>
            </div>
            <p className="field-helper mt-0">
              Models how total weighted lottery entries change if higher Feb 9, 2027 cutoffs shrink the pool (raises odds per entry).
            </p>
            <input
              id="sim-pool-compression"
              type="range"
              min={MIN_POOL_COMPRESSION_PCT}
              max={MAX_POOL_COMPRESSION_PCT}
              step={1}
              value={poolCompressionPct}
              onChange={(e) => setPoolCompressionPct(Number.parseInt(e.target.value, 10))}
              className="w-full accent-[var(--color-brand-primary)] cursor-pointer"
            />
            <div className="flex justify-between type-caption text-text-muted tabular-nums">
              <span>+25% bigger</span>
              <span>0% base</span>
              <span>−50% smaller</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {POOL_COMPRESSION_PRESETS.map((preset) => {
                const isActive = poolCompressionPct === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setPoolCompressionPct(preset.value)}
                    className={`min-h-[36px] rounded-[var(--radius-md)] border px-2 py-1 text-xs font-medium transition-colors ${
                      isActive
                        ? "border-brand-primary bg-brand-primary-muted text-brand-primary-hover font-semibold"
                        : "border-border bg-bg-main text-text-secondary hover:border-border-strong hover:text-text-primary"
                    }`}
                  >
                    {preset.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Optional Feb 2027 Tier-Drop Comparison */}
          <div className="space-y-1.5 border-t border-border pt-4">
            <label htmlFor="sim-projected-level" className="field-label">
              Compare Feb 2027 Projected Tier (Optional)
            </label>
            <select
              id="sim-projected-level"
              value={projectedLevel === null ? "" : String(projectedLevel)}
              onChange={(e) =>
                setProjectedLevel(
                  e.target.value === "" ? null : (Number.parseInt(e.target.value, 10) as 0 | 1 | 2 | 3 | 4)
                )
              }
              className="select-field text-base sm:text-[15px]"
            >
              <option value="">No tier drop comparison</option>
              <option value="4">Est. Feb 2027: Level IV (4×)</option>
              <option value="3">Est. Feb 2027: Level III (3×)</option>
              <option value="2">Est. Feb 2027: Level II (2×)</option>
              <option value="1">Est. Feb 2027: Level I (1×)</option>
              <option value="0">Falls Below Est. Level I (Ineligible)</option>
            </select>
            <p className="field-helper">
              Shows how much the national pool must shrink to break even if your salary drops a tier.
            </p>
          </div>

          {/* 6. Advanced Assumptions Accordion */}
          <div className="border-t border-border pt-3">
            <button
              type="button"
              aria-expanded={showAdvanced}
              aria-controls="sim-advanced-assumptions"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="flex w-full min-h-[40px] items-center justify-between text-left type-caption font-semibold text-text-secondary hover:text-text-primary transition-colors"
            >
              <span>Advanced Model Assumptions</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-150 ${showAdvanced ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>
            {showAdvanced && (
              <div id="sim-advanced-assumptions" className="mt-3 space-y-3 rounded-[var(--radius-md)] border border-border bg-bg-main p-3.5">
                <div className="space-y-1.5">
                  <div className="flex justify-between type-caption">
                    <label htmlFor="sim-masters-share" className="font-semibold text-text-primary">
                      Assumed U.S. Master&apos;s Cap Share
                    </label>
                    <span className="font-semibold text-brand-primary tabular-nums">
                      {Math.round(mastersShare * 100)}%
                    </span>
                  </div>
                  <input
                    id="sim-masters-share"
                    type="range"
                    min={Math.round(MIN_MASTERS_SHARE * 100)}
                    max={Math.round(MAX_MASTERS_SHARE * 100)}
                    step={5}
                    value={Math.round(mastersShare * 100)}
                    onChange={(e) => setMastersShare(Number.parseInt(e.target.value, 10) / 100)}
                    className="w-full accent-[var(--color-brand-primary)] cursor-pointer"
                  />
                  <p className="type-caption font-normal text-text-muted leading-snug">
                    Used only for Regular vs. Master&apos;s split models. DHS does not publish separate per-tier Master&apos;s percentages.
                  </p>
                </div>
                <p className="type-caption font-normal text-text-secondary leading-relaxed tabular-nums">
                  <strong>Fixed baseline:</strong> DHS single-entry odds = {formatPercent(DHS_BASELINE_SINGLE_ENTRY_ODDS, 2)} · Prior random baseline = {formatPercent(DHS_UNIFORM_BASELINE_ODDS, 2)}.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Results Column */}
        <div className="flex flex-col gap-5 min-w-0">
          {/* Primary Metric Cards */}
          <section aria-label="Simulated lottery probabilities" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="card-metric">
              <div className="flex items-center justify-between gap-2">
                <p className="type-caption font-semibold text-text-secondary">
                  {isIneligibleProjected ? "Est. Feb 2027 Odds" : "Single-Year Odds"}
                </p>
                <span className={isIneligibleProjected ? "badge badge-error" : `badge ${getTierSoftBadgeClass(wageLevel)}`}>
                  {isIneligibleProjected ? "Below L1" : `L${wageLevel}`}
                </span>
              </div>
              <p className={`mt-2 type-stat ${isIneligibleProjected ? "text-error-text" : "text-text-primary"}`}>
                {isIneligibleProjected ? "0.0%" : formatPercent(activeTierResult.selectedSingleYearOdds, 1)}
              </p>
              <p className="mt-1 type-caption font-normal text-text-muted tabular-nums">
                {isIneligibleProjected
                  ? `Active L${wageLevel} baseline: ${formatPercent(activeTierResult.selectedSingleYearOdds, 1)}`
                  : activeTrackMeta.shortLabel}
              </p>
            </div>

            <div className={`card-metric ${isIneligibleProjected ? "border-error-border bg-error-bg" : "border-brand-primary-border bg-brand-primary-muted"}`}>
              <div className="flex items-center justify-between gap-2">
                <p className={`type-caption font-semibold tabular-nums ${isIneligibleProjected ? "text-error-text" : "text-brand-primary-hover"}`}>
                  {attempts}-Year Cumulative
                </p>
                <span className={isIneligibleProjected ? "badge badge-error tabular-nums" : "badge badge-primary tabular-nums"}>
                  {isIneligibleProjected ? "Ineligible" : `${attempts}× draws`}
                </span>
              </div>
              <p className={`mt-2 type-stat ${isIneligibleProjected ? "text-error-text" : "text-brand-primary"}`}>
                {isIneligibleProjected ? "0.0%" : formatPercent(activeTierResult.cumulativeOdds, 1)}
              </p>
              <p className="mt-1 type-caption font-normal text-text-secondary tabular-nums">
                {isIneligibleProjected
                  ? "Below Est. Feb 2027 Level I floor"
                  : `${formatPercent(activeTierResult.missAllOdds, 1)} chance unselected all ${attempts} yrs`}
              </p>
            </div>

            <div className="card-metric">
              <p className="type-caption font-semibold text-text-secondary">vs. DHS Baseline</p>
              <p
                className={`mt-2 type-stat ${
                  activeTierResult.deltaVsDhsBaselinePts > 0.05
                    ? "text-success-text"
                    : activeTierResult.deltaVsDhsBaselinePts < -0.05
                      ? "text-error-text"
                      : "text-text-primary"
                }`}
              >
                {formatSignedPoints(activeTierResult.deltaVsDhsBaselinePts, 1)}
              </p>
              <p className="mt-1 type-caption font-normal text-text-muted tabular-nums">
                DHS exhibit: {formatPercent(activeTierResult.dhsBaselineOdds, 2)}
              </p>
            </div>

            <div className="card-metric">
              <p className="type-caption font-semibold text-text-secondary">Weighted Entries</p>
              <p className="mt-2 type-stat text-text-primary">
                {activeTierResult.entries}×
              </p>
              <p className="mt-1 type-caption font-normal text-text-muted tabular-nums">
                {nextTierResult
                  ? `Next tier (L${nextTierResult.wageLevel}): ${formatPercent(nextTierResult.selectedSingleYearOdds, 1)}`
                  : "Maximum entry weight"}
              </p>
            </div>
          </section>

          {/* Optional Feb 2027 Downgrade Break-Even Callout */}
          {downgradeImpact && (
            <section
              aria-label="Feb 2027 tier change break-even analysis"
              className={`card-container p-4 sm:p-5 border-l-4 ${
                downgradeImpact.toLevel === 0
                  ? "border-l-error bg-error-bg"
                  : downgradeImpact.entriesDelta < 0
                    ? "border-l-warning bg-warning-bg"
                    : "border-l-success bg-success-bg"
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {downgradeImpact.toLevel === 0 ? (
                      <AlertTriangle className="h-4 w-4 text-error-text shrink-0" aria-hidden="true" />
                    ) : downgradeImpact.entriesDelta < 0 ? (
                      <TrendingDown className="h-4 w-4 text-warning-text shrink-0" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 text-success-text shrink-0" aria-hidden="true" />
                    )}
                    <h3 className="type-h4 text-text-primary">
                      {downgradeImpact.toLevel === 0
                        ? `Level ${downgradeImpact.fromLevel} → Below Est. Level I`
                        : downgradeImpact.entriesDelta < 0
                          ? `Level ${downgradeImpact.fromLevel} → Est. Level ${downgradeImpact.toLevel} (${downgradeImpact.fromLevel}× → ${downgradeImpact.toLevel}×)`
                          : `Holds Level ${downgradeImpact.toLevel} (${downgradeImpact.toLevel}×)`}
                    </h3>
                  </div>
                  <p className="type-body-sm text-text-primary">
                    {downgradeImpact.toLevel === 0 ? (
                      <>
                        A salary below the new Feb 9, 2027 Level I floor cannot qualify for a new H-1B LCA unless base pay rises or a separate prevailing-wage exception/survey applies. Prioritize fallback pathways below.
                      </>
                    ) : downgradeImpact.entriesDelta < 0 ? (
                      <>
                        Single-year odds shift from{" "}
                        <strong className="tabular-nums">
                          {formatPercent(downgradeImpact.fromOddsBaseline, 1)} (L{downgradeImpact.fromLevel} baseline)
                        </strong>{" "}
                        to{" "}
                        <strong className="tabular-nums">
                          {formatPercent(downgradeImpact.toOddsCompressed, 1)} (L{downgradeImpact.toLevel} at {compressionLabel})
                        </strong>{" "}
                        (
                        <strong className="tabular-nums">{formatSignedPoints(downgradeImpact.netDeltaPts, 1)}</strong>
                        ). To break even solely from fewer competing entries, the national weighted pool would need to shrink by{" "}
                        <strong className="tabular-nums">{downgradeImpact.breakEvenPoolCompressionPct}%</strong>.
                      </>
                    ) : (
                      <>
                        Keeping your wage tier means any Feb 2027 pool compression works in your favor (current scenario:{" "}
                        <strong className="tabular-nums">{formatPercent(downgradeImpact.toOddsCompressed, 1)}</strong>{" "}
                        vs.{" "}
                        <strong className="tabular-nums">{formatPercent(downgradeImpact.fromOddsBaseline, 1)}</strong>{" "}
                        baseline).
                      </>
                    )}
                  </p>
                </div>
                {downgradeImpact.entriesDelta < 0 && downgradeImpact.toLevel > 0 && (() => {
                  const targetCompression = Math.min(
                    MAX_POOL_COMPRESSION_PCT,
                    Math.round(downgradeImpact.breakEvenPoolCompressionPct)
                  );
                  const isAtBreakEven = poolCompressionPct === targetCompression;
                  return (
                    <button
                      type="button"
                      disabled={isAtBreakEven}
                      onClick={() => setPoolCompressionPct(targetCompression)}
                      className="btn-secondary btn-sm whitespace-nowrap shrink-0 self-start sm:self-auto"
                    >
                      {isAtBreakEven
                        ? `At −${targetCompression}% break-even`
                        : `Test ${targetCompression}% drop`}
                    </button>
                  );
                })()}
              </div>
            </section>
          )}

          {/* Side-by-Side Visual Bars & Multi-Year Comparison Table */}
          <section aria-labelledby="sim-tier-matrix-heading" className="card-container overflow-hidden">
            <div className="border-b border-border bg-bg-subtle px-4 py-3.5 sm:px-5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 id="sim-tier-matrix-heading" className="type-h4">
                  Odds Across All Wage Levels ({activeTrackMeta.shortLabel})
                </h2>
                <p className="type-caption font-normal text-text-muted-strong">
                  Single-year vs. cumulative 2- and 3-year chances at{" "}
                  <span className="font-semibold text-text-primary tabular-nums">{compressionLabel}</span>.
                </p>
              </div>
              <span className="type-caption font-semibold text-text-secondary tabular-nums self-start sm:self-auto">
                Prior random lottery: ~{formatPercent(DHS_UNIFORM_BASELINE_ODDS, 1)}/yr
              </span>
            </div>

            {/* Visual Single-Year Horizontal Bars */}
            <div className="p-4 sm:p-5 space-y-3 border-b border-border bg-bg-surface">
              {allTierResults.map((row) => {
                const token = WAGE_LEVEL_TOKENS[row.wageLevel];
                const isSelected = row.wageLevel === wageLevel;
                const widthPct = Math.max(4, Math.min(100, row.selectedSingleYearOdds * 100));
                const dhsMarkerPct = Math.max(0, Math.min(100, row.dhsBaselineOdds * 100));
                return (
                  <button
                    key={row.wageLevel}
                    type="button"
                    onClick={() => setWageLevel(row.wageLevel)}
                    className={`w-full text-left rounded-[var(--radius-md)] border px-3 py-2.5 transition-colors ${
                      isSelected
                        ? "border-brand-primary bg-brand-primary-muted"
                        : "border-transparent hover:border-border hover:bg-bg-main"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`badge ${getTierSoftBadgeClass(row.wageLevel)}`}>
                          <span
                            className="h-2 w-2 rounded-xs shrink-0"
                            style={{ backgroundColor: token.graphic }}
                            aria-hidden="true"
                          />
                          {token.label} ({row.entries}×)
                        </span>
                        {isSelected && (
                          <span className="type-caption font-semibold text-brand-primary">
                            Selected
                          </span>
                        )}
                      </div>
                      <div className="flex items-baseline gap-3 tabular-nums">
                        <span className="text-sm font-bold text-text-primary">
                          {formatPercent(row.selectedSingleYearOdds, 1)} / yr
                        </span>
                        <span className="type-caption font-medium text-text-secondary">
                          {formatPercent(row.cumulativeOdds, 1)} over {attempts} yr{attempts === 1 ? "" : "s"}
                        </span>
                      </div>
                    </div>
                    <div className="relative h-3 w-full overflow-hidden rounded-full bg-bg-subtle">
                      <div
                        className="h-full rounded-full transition-all duration-200"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: token.fill,
                        }}
                        aria-hidden="true"
                      />
                      {/* Reference marker for DHS baseline at 0% compression */}
                      <div
                        className="pointer-events-none absolute inset-y-0 w-0.5 bg-text-primary"
                        style={{ left: `${dhsMarkerPct}%` }}
                        title={`DHS baseline: ${formatPercent(row.dhsBaselineOdds, 2)}`}
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                );
              })}
              <p className="type-caption font-normal text-text-muted pt-1">
                Dark vertical tick marks show the DHS FR Doc. 2025-23853 baseline (0% compression) for each wage level. Click any row to select it.
              </p>
            </div>

            {/* Multi-Year Table */}
            <p className="border-b border-border bg-bg-main px-4 py-1.5 type-caption sm:hidden">
              Scroll sideways to compare 1-, 2-, and 3-year cumulative odds
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left">
                <thead>
                  <tr className="table-header-row">
                    <th className="px-4 py-2.5 sm:px-5">Wage Level</th>
                    <th className="px-3 py-2.5 text-right">1 Season</th>
                    <th className="px-3 py-2.5 text-right">2 Seasons</th>
                    <th className="px-3 py-2.5 text-right">3 Seasons (STEM)</th>
                    {attempts > 3 && (
                      <th className="px-3 py-2.5 text-right text-brand-primary">{attempts} Seasons</th>
                    )}
                    <th className="px-4 py-2.5 text-right sm:px-5">vs. DHS Base</th>
                  </tr>
                </thead>
                <tbody className="bg-bg-surface">
                  {comparisonRows.map((row) => {
                    const isSelected = row.tier === wageLevel;
                    return (
                      <tr
                        key={row.tier}
                        className={isSelected ? "bg-brand-primary-muted" : "hover:bg-bg-main transition-colors"}
                      >
                        <td className="table-cell sm:px-5 font-semibold text-text-primary">
                          Level {row.tier}{" "}
                          <span className="ml-1 type-caption font-normal text-text-muted tabular-nums">
                            ({row.tier}×)
                          </span>
                        </td>
                        <td className="table-cell px-3 text-right tabular-nums font-semibold">
                          {formatPercent(row.y1, 1)}
                        </td>
                        <td className="table-cell px-3 text-right tabular-nums text-text-secondary">
                          {formatPercent(row.y2, 1)}
                        </td>
                        <td className="table-cell px-3 text-right tabular-nums text-text-secondary">
                          {formatPercent(row.y3, 1)}
                        </td>
                        {attempts > 3 && row.ySelected !== null && (
                          <td className="table-cell px-3 text-right tabular-nums font-semibold text-brand-primary">
                            {formatPercent(row.ySelected, 1)}
                          </td>
                        )}
                        <td
                          className={`table-cell sm:px-5 text-right tabular-nums font-semibold ${
                            row.deltaPts > 0.05
                              ? "text-success-text"
                              : row.deltaPts < -0.05
                                ? "text-error-text"
                                : "text-text-secondary"
                          }`}
                        >
                          {formatSignedPoints(row.deltaPts, 1)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Salary Upgrade Leverage Callout */}
          {nextTierResult && (
            <div className="card-info p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-brand-primary-border bg-bg-surface text-brand-primary">
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="type-h4">
                    Level {wageLevel} → Level {nextTierResult.wageLevel} Lift
                  </h3>
                  <p className="type-body-sm text-text-secondary mt-0.5 tabular-nums">
                    Moving up one tier raises single-year odds from{" "}
                    <strong className="text-text-primary">{formatPercent(activeTierResult.selectedSingleYearOdds, 1)}</strong>{" "}
                    to{" "}
                    <strong className="text-brand-primary">{formatPercent(nextTierResult.selectedSingleYearOdds, 1)}</strong>{" "}
                    ({formatSignedPoints((nextTierResult.selectedSingleYearOdds - activeTierResult.selectedSingleYearOdds) * 100, 1)}) — and{" "}
                    {attempts}-year cumulative odds to{" "}
                    <strong className="text-brand-primary">{formatPercent(nextTierResult.cumulativeOdds, 1)}</strong>.
                  </p>
                </div>
              </div>
              <Link href={mapBackHref} prefetch={false} className="btn-primary btn-sm whitespace-nowrap shrink-0 self-start sm:self-auto">
                See $ gap on Map
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Deterministic Fallback Pathway Triage */}
      <section aria-labelledby="fallback-pathways-heading" className="card-container p-5 sm:p-7 space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-4">
          <div className="space-y-1 max-w-3xl">
            <p className="type-eyebrow inline-flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Alternative Strategy Checklist · Private (Runs in Your Browser)
            </p>
            <h2 id="fallback-pathways-heading" className="type-h2">
              Fallback Pathways If H-1B Odds Look Too Low
            </h2>
            <p className="type-body-sm text-text-muted">
              Check any facts that apply to you to sort realistic non-lottery or cap-exempt visa pathways and smart questions to ask an immigration attorney. No personal data leaves your browser.
            </p>
          </div>
          {profile.lowOptRunway && (
            <span className="badge badge-warning self-start sm:self-auto py-1 px-2.5">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              Time-sensitive runway (&lt;18 mo)
            </span>
          )}
        </div>

        {/* Profile Checkboxes */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {PATHWAY_QUESTIONS.map((q) => {
            const checked = profile[q.key];
            return (
              <label
                key={q.key}
                className={`flex items-start gap-3 rounded-[var(--radius-lg)] border p-3.5 cursor-pointer transition-colors ${
                  checked
                    ? "border-brand-primary bg-brand-primary-muted"
                    : "border-border bg-bg-main hover:border-border-strong"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleProfileFlag(q.key)}
                  className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-brand-primary)] cursor-pointer"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-text-primary leading-snug">
                    {q.label}
                  </span>
                  <span className="block type-caption font-normal text-text-muted mt-0.5 leading-snug">
                    {q.helper}
                  </span>
                </span>
              </label>
            );
          })}
        </div>

        {/* Urgency Banner when Ineligible under Feb 2027 OR Low OPT Runway + Low Cumulative Odds */}
        {(isIneligibleProjected || (profile.lowOptRunway && activeTierResult.cumulativeOdds < 0.65)) && (
          <div className={`alert ${isIneligibleProjected ? "alert-error" : "alert-warning"}`} role="status">
            <AlertTriangle className={`h-4 w-4 shrink-0 mt-0.5 ${isIneligibleProjected ? "text-error-text" : "text-warning-text"}`} aria-hidden="true" />
            <p className="text-text-primary">
              {isIneligibleProjected ? (
                <>
                  <strong>Urgent fallback planning:</strong> Your selected scenario falls below the estimated Feb 9, 2027 Level I floor (ineligible for a new cap-subject H-1B LCA without higher base pay or a valid prevailing-wage exception). Prioritize non-lottery pathways (cap-exempt H-1B, EB-2 NIW, O-1A, L-1, or treaty visas) alongside base-pay negotiation with counsel.
                </>
              ) : (
                <>
                  <strong>Planning alert:</strong> With less than 18 months of status remaining and a simulated{" "}
                  <strong className="tabular-nums">{formatPercent(activeTierResult.cumulativeOdds, 1)}</strong>{" "}
                  cumulative chance, building O-1A or EB-2 NIW evidence can take 2–6+ months. Consider reviewing backup options with qualified immigration counsel early rather than waiting for March lottery results.
                </>
              )}
            </p>
          </div>
        )}

        {/* Ranked Pathway Cards */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 items-start">
          {pathways.map((pathway) => {
            const isExpanded = expandedPathwayId === pathway.id;
            return (
              <article
                key={pathway.id}
                className="rounded-[var(--radius-lg)] border border-border bg-bg-surface p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`badge ${getFitBadgeClass(pathway.fit)}`}>
                        {pathway.fitLabel}
                      </span>
                      {pathway.selfPetition && (
                        <span className="badge badge-info">Self-petition</span>
                      )}
                    </div>
                    <h3 className="type-h4 leading-snug">{pathway.name}</h3>
                    <p className="type-caption font-normal text-text-muted">{pathway.category}</p>
                  </div>
                </div>

                <p className="type-body-sm text-text-secondary leading-relaxed">{pathway.whyItFits}</p>

                <div className="rounded-[var(--radius-md)] border border-border bg-bg-main px-3 py-2 type-caption text-text-primary">
                  <strong className="font-semibold">Feb 9, 2027 rule:</strong> {pathway.feb2027RuleImpact}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 mt-auto">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedPathwayId(isExpanded ? null : pathway.id)}
                    className="inline-flex min-h-[36px] items-center gap-1 type-caption font-semibold text-brand-primary hover:underline"
                  >
                    {isExpanded ? "Hide criteria & counsel questions" : "See criteria & counsel questions"}
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-150 ${isExpanded ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                  {pathway.internalLink && (
                    <Link
                      href={pathway.internalLink.href}
                      prefetch={false}
                      className="inline-flex min-h-[36px] items-center gap-1 type-caption font-semibold text-text-secondary hover:text-brand-primary"
                    >
                      {pathway.internalLink.label}
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>

                {isExpanded && (
                  <div className="space-y-3 border-t border-border pt-3 type-caption">
                    <div>
                      <p className="font-semibold text-text-primary mb-1">Typical criteria checked</p>
                      <ul className="space-y-1 text-text-secondary list-disc pl-4">
                        {pathway.keyCriteria.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <p className="rounded-[var(--radius-md)] border border-warning-border bg-warning-bg px-3 py-2 text-warning-text leading-relaxed">
                      <strong>Watch-out:</strong> {pathway.riskOrCaveat}
                    </p>
                    <div>
                      <p className="font-semibold text-text-primary mb-1">Questions to ask an immigration attorney</p>
                      <ul className="space-y-1 text-text-secondary list-disc pl-4">
                        {pathway.counselQuestions.map((q) => (
                          <li key={q}>{q}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* Editorial Independence & Legal Notice */}
        <div className="rounded-[var(--radius-lg)] border border-border bg-bg-subtle p-4 flex items-start gap-3">
          <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-text-secondary" aria-hidden="true" />
          <p className="type-caption font-normal text-text-muted-strong leading-relaxed">
            <strong className="font-semibold text-text-primary">Editorial independence &amp; legal disclaimer:</strong> This triage ranks general visa pathways strictly from statutory categories and the boxes you check above—never from sponsorships or advertising. WageMap is an informational tool, not a law firm, and does not provide legal advice or assess individual petition approval odds.
          </p>
        </div>
      </section>

      {/* Transparent Formula & Sources Card */}
      <section aria-labelledby="sim-methodology-heading" className="card-container p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Scale className="h-4 w-4 text-brand-primary" aria-hidden="true" />
          <h2 id="sim-methodology-heading" className="type-h4">
            How These Numbers Are Calculated
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-[var(--radius-lg)] border border-border bg-bg-main p-3.5 space-y-1">
            <p className="type-label text-brand-primary">1. DHS Weighted Baseline</p>
            <p className="type-caption font-normal text-text-secondary leading-relaxed tabular-nums">
              Calibrated to FR Doc. 2025-23853 (90 FR 60864): Level I = 15.29% (1×), Level II = 30.58% (2×), Level III = 45.87% (3×), Level IV = 61.16% (4×).
            </p>
          </div>
          <div className="rounded-[var(--radius-lg)] border border-border bg-bg-main p-3.5 space-y-1">
            <p className="type-label text-brand-primary">2. Pool Compression Factor</p>
            <p className="type-caption font-normal text-text-secondary leading-relaxed">
              Scales per-entry odds by <span className="tabular-nums font-semibold">1 ÷ (1 − d)</span>, where <span className="tabular-nums font-semibold">d</span> is the % drop in total weighted entries across all registrants (capped at 99%).
            </p>
          </div>
          <div className="rounded-[var(--radius-lg)] border border-border bg-bg-main p-3.5 space-y-1">
            <p className="type-label text-brand-primary">3. Multi-Year &amp; Master&apos;s Cap</p>
            <p className="type-caption font-normal text-text-secondary leading-relaxed">
              Cumulative odds use <span className="tabular-nums font-semibold">1 − (1 − p)^n</span> assuming independent seasons. Master&apos;s Cap adds a modeled 20k second draw conserving total cap ratios.
            </p>
          </div>
        </div>
        <div className="alert alert-warning px-3.5 py-2.5 text-xs">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-warning-text" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong>Important limitation:</strong> Actual FY 2027/FY 2028 USCIS odds depend on total unique beneficiaries, the true wage-level distribution, and employer salary adjustments after February 9, 2027. Official citations:{" "}
            <a
              href={FEDERAL_REGISTER_RULE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-brand-primary underline underline-offset-2"
            >
              DHS Weighted Selection Rule (FR 2025-23853)
            </a>{" "}
            and{" "}
            <a
              href={WAGE_RULE_2027_FEDERAL_REGISTER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-brand-primary underline underline-offset-2"
            >
              DOL Feb 9, 2027 Wage Rule (FR 2026-25225)
            </a>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
