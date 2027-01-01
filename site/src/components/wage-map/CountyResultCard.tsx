"use client";

import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  Info,
  MapPin,
  Pin,
  TrendingDown,
  X,
} from "lucide-react";
import { LOTTERY_SIMULATOR_PATH } from "@/lib/lotterySimulator";
import {
  formatThresholdIncreasePct,
  getWageLevelOdds,
  type WageLevelComparison,
} from "@/lib/soc";
import WageTierRuler from "./WageTierRuler";
import { getTierBadgeStyle, padFips, type WageData, type WageFeatureProperties } from "./types";

const SAMPLE_COUNTIES = [
  { label: "Santa Clara, CA", state: "CA", fips: "06085" },
  { label: "King, WA", state: "WA", fips: "53033" },
  { label: "New York, NY", state: "NY", fips: "36061" },
  { label: "Travis, TX", state: "TX", fips: "48453" },
] as const;

interface CountyResultCardProps {
  socCode: string;
  jobTitle?: string;
  effectiveSalary: number;
  selectedCountyProps: WageFeatureProperties | null;
  selectedCountyProjected: WageData | null;
  selectedHasValidWages: boolean;
  selectedHasValidProjected: boolean;
  selectedCountyLevel: 0 | 1 | 2 | 3 | 4;
  selectedCountyProjectedLevel: 0 | 1 | 2 | 3 | 4;
  selectedCountyNextDelta: { nextLevel: 1 | 2 | 3 | 4; gap: number } | null;
  selectedCountyProjectedNextDelta: { nextLevel: 1 | 2 | 3 | 4; gap: number } | null;
  selectedCountyComparison: WageLevelComparison | null;
  salaryNeededToKeepCurrentLevel: { level: number; targetThreshold: number; gap: number } | null;
  isEstimatedOnlyMode: boolean;
  hasProjectedDataset: boolean;
  pinnedFips: string[];
  maxPinnedCounties: number;
  onTogglePinCounty: (fips: string) => void;
  onSelectQuickCounty?: (stateCode: string, fips: string, label: string) => void;
  onClearCounty: () => void;
}

export default function CountyResultCard({
  socCode,
  jobTitle,
  effectiveSalary,
  selectedCountyProps,
  selectedCountyProjected,
  selectedHasValidWages,
  selectedHasValidProjected,
  selectedCountyLevel,
  selectedCountyProjectedLevel,
  selectedCountyNextDelta,
  selectedCountyProjectedNextDelta,
  selectedCountyComparison,
  salaryNeededToKeepCurrentLevel,
  isEstimatedOnlyMode,
  hasProjectedDataset,
  pinnedFips,
  maxPinnedCounties,
  onTogglePinCounty,
  onSelectQuickCounty,
  onClearCounty,
}: CountyResultCardProps) {
  const paddedFips = selectedCountyProps?.fips ? padFips(selectedCountyProps.fips) : "";
  const isPinned = paddedFips ? pinnedFips.includes(paddedFips) : false;
  const canPinMore = isPinned || pinnedFips.length < maxPinnedCounties;

  const simulatorHref = (() => {
    if (!selectedCountyProps) return LOTTERY_SIMULATOR_PATH;
    const params = new URLSearchParams();
    if (selectedCountyLevel >= 1) params.set("level", String(selectedCountyLevel));
    if (selectedHasValidProjected && effectiveSalary > 0) {
      params.set("projectedLevel", String(selectedCountyProjectedLevel));
    }
    if (socCode) params.set("soc", socCode);
    if (effectiveSalary > 0) params.set("salary", String(Math.round(effectiveSalary)));
    if (selectedCountyProps.s) params.set("state", selectedCountyProps.s);
    if (paddedFips) params.set("fips", paddedFips);
    params.set("county", `${selectedCountyProps.c}, ${selectedCountyProps.s}`);
    return `${LOTTERY_SIMULATOR_PATH}?${params.toString()}`;
  })();

  const liveSummary = selectedCountyProps
    ? isEstimatedOnlyMode
      ? `${selectedCountyProps.c}, ${selectedCountyProps.s}: ${
          selectedHasValidProjected
            ? `Estimated Feb 2027 ${getWageLevelOdds(selectedCountyProjectedLevel)?.label ?? "Below Level I"}`
            : "Estimated Feb 2027 data unavailable"
        } at $${effectiveSalary.toLocaleString()}.`
      : `${selectedCountyProps.c}, ${selectedCountyProps.s}: ${
          selectedHasValidWages
            ? `Active ${getWageLevelOdds(selectedCountyLevel)?.label ?? "Below Level I"}`
            : "Active OEWS data unavailable"
        }${
          selectedHasValidProjected
            ? `, Estimated Feb 2027 ${getWageLevelOdds(selectedCountyProjectedLevel)?.label ?? "Below Level I"}`
            : ""
        } at $${effectiveSalary.toLocaleString()}.`
    : "No county selected.";

  return (
    <section
      aria-label="Wage level calculator result"
      className="card-container p-4 sm:p-5"
    >
      <p className="sr-only" aria-live="polite">
        {liveSummary}
      </p>
      {selectedCountyProps ? (
        <div className="space-y-4">
          {/* Header Row */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[var(--color-brand-primary)]">
                  {isEstimatedOnlyMode ? "Estimated Feb 2027 result" : "County wage comparison"}
                </span>
                <span className="badge badge-neutral tabular-nums">
                  SOC {socCode}
                </span>
              </div>
              <h3 className="text-xl font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
                {selectedCountyProps.c}, {selectedCountyProps.s}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] tabular-nums">
                {isEstimatedOnlyMode ? (
                  !selectedHasValidProjected ? (
                    "Estimated Feb 2027 wage thresholds are unavailable for this occupation in this county."
                  ) : (
                    <>
                      At <span className="font-semibold text-[var(--color-text-primary)]">${effectiveSalary.toLocaleString()}</span> base pay
                      {effectiveSalary <= 0
                        ? " — enter annual base salary above to calculate your estimated tier."
                        : selectedCountyProjectedNextDelta
                          ? ` — $${selectedCountyProjectedNextDelta.gap.toLocaleString()} below estimated Level ${selectedCountyProjectedNextDelta.nextLevel}.`
                          : " — highest estimated tier reached."}
                    </>
                  )
                ) : !selectedHasValidWages ? (
                  "OEWS prevailing wage thresholds are unavailable for this occupation in this county."
                ) : (
                  <>
                    At <span className="font-semibold text-[var(--color-text-primary)]">${effectiveSalary.toLocaleString()}</span> base pay
                    {effectiveSalary <= 0
                      ? " — enter annual base salary above to compare current vs. estimated Feb 2027 levels."
                      : selectedCountyNextDelta
                        ? ` — $${selectedCountyNextDelta.gap.toLocaleString()} below active Level ${selectedCountyNextDelta.nextLevel}.`
                        : " — highest active OEWS tier reached."}
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {selectedCountyLevel >= 1 && effectiveSalary > 0 && (
                <Link
                  href={simulatorHref}
                  prefetch={false}
                  className="btn-secondary btn-sm whitespace-nowrap"
                >
                  <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                  Simulate odds
                </Link>
              )}

              {paddedFips && (selectedHasValidWages || selectedHasValidProjected) && (
                <button
                  type="button"
                  disabled={!canPinMore}
                  onClick={() => onTogglePinCounty(paddedFips)}
                  title={
                    isPinned
                      ? "Remove from comparison tray"
                      : !canPinMore
                        ? `You can pin up to ${maxPinnedCounties} counties`
                        : "Pin this county to compare side by side"
                  }
                  className={isPinned ? "btn-primary btn-sm" : "btn-secondary btn-sm"}
                >
                  {isPinned ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Pinned
                    </>
                  ) : (
                    <>
                      <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                      Pin to compare
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={onClearCounty}
                className="btn-secondary btn-sm"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            </div>
          </div>

          {/* Primary Tier Summary Banner */}
          {isEstimatedOnlyMode ? (
            selectedHasValidProjected && (
              <div className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-[var(--color-brand-primary-border)] bg-[var(--color-brand-primary-muted)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold text-[var(--color-brand-primary-hover)]">
                    Est. Feb 9, 2027 Rule (Modeled)
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-[var(--color-text-primary)]">
                    {getWageLevelOdds(selectedCountyProjectedLevel)?.label ?? "Below Estimated Level I"}
                  </p>
                </div>
                <span
                  className={`badge self-start sm:self-auto px-3 py-1.5 ${getTierBadgeStyle(selectedCountyProjectedLevel)}`}
                >
                  {getWageLevelOdds(selectedCountyProjectedLevel)
                    ? `${getWageLevelOdds(selectedCountyProjectedLevel)!.entries}× entries · ${getWageLevelOdds(selectedCountyProjectedLevel)!.estOdds} est. odds`
                    : "Under estimated floor"}
                </span>
              </div>
            )
          ) : (
            selectedHasValidWages && (
              <div className="grid grid-cols-1 gap-2.5 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-3 sm:p-3.5 md:grid-cols-[1fr_auto_1fr_auto] md:items-center">
                <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-3.5 py-2.5">
                  <p className="text-xs font-semibold text-[var(--color-text-muted)]">
                    Active rule (2026–27)
                  </p>
                  <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-base font-bold text-[var(--color-text-primary)]">
                      {getWageLevelOdds(selectedCountyLevel)?.label ?? "Below Level I"}
                    </span>
                    <span
                      className={`badge ${getTierBadgeStyle(selectedCountyLevel)}`}
                    >
                      {getWageLevelOdds(selectedCountyLevel)
                        ? `${getWageLevelOdds(selectedCountyLevel)!.entries}× · ${getWageLevelOdds(selectedCountyLevel)!.estOdds}`
                        : "Under L1"}
                    </span>
                  </div>
                </div>

                <div className="hidden md:flex items-center justify-center">
                  <ArrowRight className="h-4 w-4 text-[var(--color-text-muted)]" aria-hidden="true" />
                </div>

                <div className="rounded-[var(--radius-md)] border border-[var(--color-brand-primary-border)] bg-[var(--color-bg-surface)] px-3.5 py-2.5">
                  <p className="text-xs font-semibold text-[var(--color-brand-primary)]">
                    Est. Feb 9, 2027 (Modeled)
                  </p>
                  {selectedHasValidProjected ? (
                    <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-base font-bold text-[var(--color-text-primary)]">
                        {getWageLevelOdds(selectedCountyProjectedLevel)?.label ?? "Below Est. L1"}
                      </span>
                      <span
                        className={`badge ${getTierBadgeStyle(selectedCountyProjectedLevel)}`}
                      >
                        {getWageLevelOdds(selectedCountyProjectedLevel)
                          ? `${getWageLevelOdds(selectedCountyProjectedLevel)!.entries}× · ${getWageLevelOdds(selectedCountyProjectedLevel)!.estOdds}`
                          : "Under est. L1"}
                      </span>
                    </div>
                  ) : (
                    <p className="mt-1 text-xs font-medium text-[var(--color-text-muted)]">
                      Projection unavailable for this county.
                    </p>
                  )}
                </div>

                {selectedCountyComparison && effectiveSalary > 0 && selectedHasValidProjected && (
                  <div
                    className={`rounded-[var(--radius-md)] border px-3.5 py-2.5 text-left md:min-w-[175px] md:text-right ${
                      selectedCountyComparison.impactBucket === "holds"
                        ? "border-[var(--color-wage-l4-border)] bg-[var(--color-wage-l4-bg)] text-[var(--color-wage-l4-text)]"
                        : selectedCountyComparison.impactBucket === "belowCurrentL1"
                          ? "border-[var(--color-wage-below-border)] bg-[var(--color-wage-below-bg)] text-[var(--color-wage-below-text)]"
                          : selectedCountyComparison.impactBucket === "dropsBelowL1"
                            ? "border-[var(--color-wage-l1-border)] bg-[var(--color-wage-l1-bg)] text-[var(--color-wage-l1-text)]"
                            : "border-[var(--color-wage-l2-border)] bg-[var(--color-wage-l2-bg)] text-[var(--color-wage-l2-text)]"
                    }`}
                  >
                    <p className="text-xs font-semibold">Projected impact</p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-sm font-bold">
                      {selectedCountyComparison.impactBucket === "holds" ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Holds tier
                        </>
                      ) : selectedCountyComparison.impactBucket === "belowCurrentL1" ? (
                        "Below active L1"
                      ) : selectedCountyComparison.impactBucket === "dropsBelowL1" ? (
                        <>
                          <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                          Below Est. L1
                        </>
                      ) : (
                        <>
                          <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                          {selectedCountyComparison.levelDelta} tier ({selectedCountyComparison.oddsPctDelta} pts)
                        </>
                      )}
                    </p>
                    {salaryNeededToKeepCurrentLevel ? (
                      <p className="text-xs font-semibold tabular-nums">
                        +${salaryNeededToKeepCurrentLevel.gap.toLocaleString()} to hold L{salaryNeededToKeepCurrentLevel.level}
                      </p>
                    ) : selectedCountyComparison.impactBucket === "holds" ? (
                      <p className="text-xs font-medium">Same lottery weight</p>
                    ) : null}
                  </div>
                )}
              </div>
            )
          )}

          {/* Visual Proportional Salary Position Gauge */}
          {(isEstimatedOnlyMode ? selectedHasValidProjected : selectedHasValidWages) && (
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-main)] px-4 py-3.5 space-y-3">
              {!isEstimatedOnlyMode && selectedHasValidWages && (
                <WageTierRuler
                  thresholds={selectedCountyProps}
                  salary={effectiveSalary}
                  label="Active 2026–27 wage band"
                />
              )}
              {selectedHasValidProjected && selectedCountyProjected && (
                <WageTierRuler
                  thresholds={selectedCountyProjected}
                  salary={effectiveSalary}
                  label="Feb 9, 2027 projected band"
                  projected
                />
              )}
            </div>
          )}

          {/* L1–L4 Exact Threshold Tiles */}
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {(
              [
                { level: 1, amount: selectedCountyProps.l1, proj: selectedCountyProjected?.l1 ?? 0, entries: "1×", pct: "17th → 34th pct", estPct: "34th pct", tone: "border-[var(--color-wage-l1-border)] bg-[var(--color-wage-l1-bg)]" },
                { level: 2, amount: selectedCountyProps.l2, proj: selectedCountyProjected?.l2 ?? 0, entries: "2×", pct: "34th → ~52nd pct", estPct: "~52nd pct", tone: "border-[var(--color-wage-l2-border)] bg-[var(--color-wage-l2-bg)]" },
                { level: 3, amount: selectedCountyProps.l3, proj: selectedCountyProjected?.l3 ?? 0, entries: "3×", pct: "50th → ~70th pct", estPct: "~70th pct", tone: "border-[var(--color-wage-l3-border)] bg-[var(--color-wage-l3-bg)]" },
                { level: 4, amount: selectedCountyProps.l4, proj: selectedCountyProjected?.l4 ?? 0, entries: "4×", pct: "67th → 88th pct", estPct: "88th pct", tone: "border-[var(--color-wage-l4-border)] bg-[var(--color-wage-l4-bg)]" },
              ] as const
            ).map((tier) => {
              const isQualifiedCurrent = selectedCountyLevel === tier.level;
              const isQualifiedProjected = selectedCountyProjectedLevel === tier.level;
              const pctIncrease =
                !isEstimatedOnlyMode && selectedHasValidProjected && tier.proj > 0
                  ? formatThresholdIncreasePct(tier.amount, tier.proj)
                  : "";

              return (
                <div
                  key={tier.level}
                  className={`rounded-[var(--radius-lg)] border px-3.5 py-3 transition-colors ${
                    isEstimatedOnlyMode
                      ? isQualifiedProjected
                        ? `${tier.tone}`
                        : "border-[var(--color-border)] bg-[var(--color-bg-surface)]"
                      : isQualifiedCurrent
                        ? `${tier.tone}`
                        : isQualifiedProjected
                          ? "border-[var(--color-brand-primary-border)] bg-[var(--color-brand-primary-muted)]"
                          : "border-[var(--color-border)] bg-[var(--color-bg-surface)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-xs font-semibold">
                    <span className="text-[var(--color-text-primary)]">Level {tier.level}</span>
                    <span className="text-[var(--color-text-secondary)] tabular-nums">{tier.entries}</span>
                  </div>

                  {isEstimatedOnlyMode ? (
                    <p className="mt-1 text-lg font-bold text-[var(--color-brand-primary)] tabular-nums">
                      {selectedHasValidProjected && tier.proj > 0
                        ? `$${tier.proj.toLocaleString()}`
                        : "—"}
                    </p>
                  ) : (
                    <>
                      <p className="mt-1 text-lg font-bold text-[var(--color-text-primary)] tabular-nums">
                        {selectedHasValidWages && tier.amount > 0
                          ? `$${tier.amount.toLocaleString()}`
                          : "—"}
                      </p>
                      {selectedHasValidProjected && tier.proj > 0 && (
                        <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-1 border-t border-[var(--color-border)] pt-1.5">
                          <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                            Est. 2027
                          </span>
                          <span className="text-xs font-semibold text-[var(--color-brand-primary-hover)] tabular-nums whitespace-nowrap">
                            ${tier.proj.toLocaleString()}
                            {pctIncrease && (
                              <span className="ml-1 text-xs font-normal text-[var(--color-text-secondary)]">
                                ({pctIncrease})
                              </span>
                            )}
                          </span>
                        </div>
                      )}
                    </>
                  )}

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
                    <span className="text-xs text-[var(--color-text-secondary)] tabular-nums">
                      {isEstimatedOnlyMode ? tier.estPct : tier.pct}
                    </span>
                    <div className="flex gap-1">
                      {!isEstimatedOnlyMode && isQualifiedCurrent && (
                        <span className="rounded-[var(--radius-xs)] bg-[var(--color-text-primary)] px-1.5 py-0.5 text-xs font-semibold text-white">
                          Active
                        </span>
                      )}
                      {isQualifiedProjected && (
                        <span className="rounded-[var(--radius-xs)] bg-[var(--color-brand-primary)] px-1.5 py-0.5 text-xs font-semibold text-white">
                          Est. 2027
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-brand-primary-muted)] text-[var(--color-brand-primary)]">
              <MapPin className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                Select a county to see exact Level I–IV thresholds
              </p>
              <p className="text-xs text-[var(--color-text-muted)]">
                Click any county on the map, use the location dropdowns above, or jump straight to a major hiring hub.
                {jobTitle && (
                  <span className="ml-1 text-[var(--color-text-secondary)] tabular-nums">
                    ({socCode} · ${effectiveSalary.toLocaleString()})
                  </span>
                )}
              </p>
            </div>
          </div>

          {onSelectQuickCounty && (
            <div className="flex flex-wrap gap-1.5 shrink-0">
              {SAMPLE_COUNTIES.map((sample) => (
                <button
                  key={sample.fips}
                  type="button"
                  onClick={() => onSelectQuickCounty(sample.state, sample.fips, sample.label)}
                  className="btn-secondary btn-sm whitespace-nowrap"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {hasProjectedDataset && (
        <div className="alert alert-warning mt-4 px-3.5 py-2.5 text-xs leading-relaxed">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong className="font-semibold">Projection notice:</strong> Est. Feb 2027 figures are modeled from DOL&apos;s published 2026–27 OEWS dataset using a truncated log-normal inversion to the 34th / ~52nd / ~70th / 88th percentile anchors (FR Doc. 2026-25225). Lottery percentages reuse DHS&apos;s baseline per-tier odds (~61% / ~46% / ~30% / ~15%).{" "}
            <Link href="/wage-rule-2027" prefetch={false} className="font-semibold text-[var(--color-brand-primary-hover)] underline underline-offset-2">
              Read methodology
            </Link>
          </p>
        </div>
      )}
    </section>
  );
}
