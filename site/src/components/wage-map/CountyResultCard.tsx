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
import {
  formatThresholdIncreasePct,
  getWageLevelOdds,
  type WageLevelComparison,
} from "@/lib/soc";
import { getTierBadgeStyle, padFips, type WageData, type WageFeatureProperties } from "./types";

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
  onClearCounty,
}: CountyResultCardProps) {
  const paddedFips = selectedCountyProps?.fips ? padFips(selectedCountyProps.fips) : "";
  const isPinned = paddedFips ? pinnedFips.includes(paddedFips) : false;
  const canPinMore = isPinned || pinnedFips.length < maxPinnedCounties;

  return (
    <section
      aria-label="Wage level calculator result"
      aria-live="polite"
      className="order-1 sm:order-5 rounded-[var(--radius-surface)] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4 shadow-[var(--shadow-surface)] sm:p-5"
    >
      {selectedCountyProps ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">
                  <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                  {isEstimatedOnlyMode ? "Estimated Feb 2027 Wage Level" : "Your Wage Level Comparison"}
                </span>
                <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--foreground-muted)]">
                  SOC {socCode}
                </span>
              </div>
              <h3 className="text-lg font-bold tracking-tight text-[var(--foreground)]">
                {selectedCountyProps.c}, {selectedCountyProps.s}
              </h3>
              <p className="text-xs font-medium text-[var(--foreground-muted)]">
                {isEstimatedOnlyMode ? (
                  !selectedHasValidProjected ? (
                    "Estimated Feb 2027 wage thresholds are unavailable for this occupation in this county."
                  ) : (
                    <>
                      At{" "}
                      <span className="font-mono font-bold text-[var(--foreground)]">
                        ${effectiveSalary.toLocaleString()}
                      </span>{" "}
                      base salary
                      {effectiveSalary <= 0
                        ? " · Enter annual base salary above to see your estimated Feb 2027 level"
                        : selectedCountyProjectedNextDelta
                          ? ` · $${selectedCountyProjectedNextDelta.gap.toLocaleString()} below estimated Level ${selectedCountyProjectedNextDelta.nextLevel}`
                          : " · Highest estimated tier reached"}
                    </>
                  )
                ) : !selectedHasValidWages ? (
                  "OEWS prevailing wage thresholds are unavailable for this occupation in this county."
                ) : (
                  <>
                    At{" "}
                    <span className="font-mono font-bold text-[var(--foreground)]">
                      ${effectiveSalary.toLocaleString()}
                    </span>{" "}
                    base salary
                    {effectiveSalary <= 0
                      ? " · Enter annual base salary above to compare current vs. estimated Feb 2027 levels"
                      : selectedCountyNextDelta
                        ? ` · $${selectedCountyNextDelta.gap.toLocaleString()} below current Level ${selectedCountyNextDelta.nextLevel}`
                        : " · Highest current OEWS tier reached"}
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start">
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
                  className={`inline-flex min-h-[40px] sm:min-h-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors disabled:opacity-45 ${
                    isPinned
                      ? "border-[var(--brand-primary)] bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]"
                      : "border-[var(--border-subtle)] bg-white text-[var(--foreground)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                  }`}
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
                className="inline-flex min-h-[40px] sm:min-h-0 items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white px-3 py-2 text-xs font-bold text-[var(--foreground-muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear county
              </button>
            </div>
          </div>

          {isEstimatedOnlyMode ? (
            selectedHasValidProjected && (
              <div className="flex flex-col gap-2 rounded-2xl border border-blue-200/90 bg-[var(--brand-primary-muted)]/35 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--brand-primary)]">
                    New Est. Feb 9, 2027 (Projected)
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-[var(--foreground)]">
                    {getWageLevelOdds(selectedCountyProjectedLevel)?.label ?? "Below Estimated Level I"}
                  </p>
                </div>
                <span
                  className={`inline-flex self-start sm:self-auto items-center rounded-lg border px-3 py-1.5 text-xs font-bold ${getTierBadgeStyle(selectedCountyProjectedLevel)}`}
                >
                  {getWageLevelOdds(selectedCountyProjectedLevel)
                    ? `${getWageLevelOdds(selectedCountyProjectedLevel)!.entries}x · ${getWageLevelOdds(selectedCountyProjectedLevel)!.estOdds} est. odds`
                    : "Under estimated floor"}
                </span>
              </div>
            )
          ) : (
            selectedHasValidWages && (
              <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--background-alt)] p-3 sm:p-4 md:grid-cols-[1fr_auto_1fr_auto] md:items-center">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-white px-3.5 py-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--foreground-muted)]">
                    Current Rule (Active 2026–27)
                  </p>
                  <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-base font-bold text-[var(--foreground)]">
                      {getWageLevelOdds(selectedCountyLevel)?.label ?? "Below Level I"}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${getTierBadgeStyle(selectedCountyLevel)}`}
                    >
                      {getWageLevelOdds(selectedCountyLevel)
                        ? `${getWageLevelOdds(selectedCountyLevel)!.entries}x · ${getWageLevelOdds(selectedCountyLevel)!.estOdds} est.`
                        : "No entry tier"}
                    </span>
                  </div>
                </div>

                <div className="hidden md:flex items-center justify-center">
                  <ArrowRight className="h-4 w-4 text-[var(--foreground-muted)]" aria-hidden="true" />
                </div>

                <div className="rounded-xl border border-blue-200/90 bg-white px-3.5 py-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--brand-primary)]">
                    New Est. (Feb 9, 2027 Rule)
                  </p>
                  {selectedHasValidProjected ? (
                    <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-base font-bold text-[var(--foreground)]">
                        {getWageLevelOdds(selectedCountyProjectedLevel)?.label ?? "Below Estimated L1"}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${getTierBadgeStyle(selectedCountyProjectedLevel)}`}
                      >
                        {getWageLevelOdds(selectedCountyProjectedLevel)
                          ? `${getWageLevelOdds(selectedCountyProjectedLevel)!.entries}x · ${getWageLevelOdds(selectedCountyProjectedLevel)!.estOdds} est.`
                          : "Under estimated floor"}
                      </span>
                    </div>
                  ) : (
                    <p className="mt-1 text-xs font-medium text-[var(--foreground-muted)]">
                      Projection unavailable for this county.
                    </p>
                  )}
                </div>

                {selectedCountyComparison && effectiveSalary > 0 && selectedHasValidProjected && (
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 text-left md:min-w-[165px] md:text-right ${
                      selectedCountyComparison.impactBucket === "holds"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                        : selectedCountyComparison.impactBucket === "belowCurrentL1"
                          ? "border-slate-300 bg-slate-100 text-slate-700"
                          : selectedCountyComparison.impactBucket === "dropsBelowL1"
                            ? "border-red-300 bg-red-50 text-red-900"
                            : "border-amber-300 bg-amber-50 text-amber-950"
                    }`}
                  >
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-80">
                      Estimated Change
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-sm font-bold">
                      {selectedCountyComparison.impactBucket === "holds" ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Holds tier
                        </>
                      ) : selectedCountyComparison.impactBucket === "belowCurrentL1" ? (
                        "Below current L1"
                      ) : selectedCountyComparison.impactBucket === "dropsBelowL1" ? (
                        <>
                          <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                          Below Estimated L1
                        </>
                      ) : (
                        <>
                          <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                          {selectedCountyComparison.levelDelta} Tier ({selectedCountyComparison.oddsPctDelta} pts)
                        </>
                      )}
                    </p>
                    {salaryNeededToKeepCurrentLevel ? (
                      <p className="text-[11px] font-semibold opacity-90">
                        +${salaryNeededToKeepCurrentLevel.gap.toLocaleString()} to hold L{salaryNeededToKeepCurrentLevel.level}
                      </p>
                    ) : selectedCountyComparison.impactBucket === "holds" ? (
                      <p className="text-[11px] font-semibold opacity-90">Same lottery weight</p>
                    ) : null}
                  </div>
                )}
              </div>
            )
          )}

          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {(
              [
                { level: 1, amount: selectedCountyProps.l1, proj: selectedCountyProjected?.l1 ?? 0, entries: "1x", pct: "17th → 34th", estPct: "34th pct", tone: "border-[var(--brand-warning)] bg-red-50/40" },
                { level: 2, amount: selectedCountyProps.l2, proj: selectedCountyProjected?.l2 ?? 0, entries: "2x", pct: "34th → ~52nd", estPct: "~52nd pct", tone: "border-[var(--brand-accent)] bg-amber-50/40" },
                { level: 3, amount: selectedCountyProps.l3, proj: selectedCountyProjected?.l3 ?? 0, entries: "3x", pct: "50th → ~70th", estPct: "~70th pct", tone: "border-[var(--brand-primary)] bg-[var(--brand-primary-muted)]/60" },
                { level: 4, amount: selectedCountyProps.l4, proj: selectedCountyProjected?.l4 ?? 0, entries: "4x", pct: "67th → 88th", estPct: "88th pct", tone: "border-[var(--brand-success)] bg-emerald-50/50" },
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
                  className={`rounded-xl border px-3.5 py-3 transition-colors ${
                    isEstimatedOnlyMode
                      ? isQualifiedProjected
                        ? `${tier.tone} shadow-sm`
                        : "border-[var(--border-subtle)] bg-[var(--background-alt)]"
                      : isQualifiedCurrent
                        ? `${tier.tone} shadow-sm`
                        : isQualifiedProjected
                          ? "border-[var(--brand-primary)]/60 bg-[var(--brand-primary-muted)]/25"
                          : "border-[var(--border-subtle)] bg-[var(--background-alt)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-xs font-bold">
                    <span className="text-[var(--foreground)]">Level {tier.level}</span>
                    <span className="text-[var(--foreground-muted)]">{tier.entries}</span>
                  </div>

                  {isEstimatedOnlyMode ? (
                    <p className="mt-1 font-mono text-base font-bold text-[var(--brand-primary)]">
                      {selectedHasValidProjected && tier.proj > 0
                        ? `$${tier.proj.toLocaleString()}`
                        : "—"}
                    </p>
                  ) : (
                    <>
                      <p className="mt-1 font-mono text-base font-bold text-[var(--foreground)]">
                        {selectedHasValidWages && tier.amount > 0
                          ? `$${tier.amount.toLocaleString()}`
                          : "—"}
                      </p>
                      {selectedHasValidProjected && tier.proj > 0 && (
                        <div className="mt-1.5 flex flex-col gap-0.5 border-t border-[var(--border-subtle)]/80 pt-1.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-1">
                          <span className="text-[10px] font-semibold text-[var(--foreground-muted)] whitespace-nowrap">
                            New Est.
                          </span>
                          <span className="font-mono text-xs font-bold text-[var(--brand-primary)] whitespace-nowrap">
                            ${tier.proj.toLocaleString()}{" "}
                            {pctIncrease && (
                              <span className="text-[10px] font-semibold text-[var(--foreground-muted)]">
                                ({pctIncrease})
                              </span>
                            )}
                          </span>
                        </div>
                      )}
                    </>
                  )}

                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1">
                    <span className="font-mono text-[9px] font-medium text-[var(--foreground-muted)]">
                      {isEstimatedOnlyMode ? tier.estPct : tier.pct}
                    </span>
                    <div className="flex gap-1">
                      {!isEstimatedOnlyMode && isQualifiedCurrent && (
                        <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[9px] font-bold text-white">
                          Now
                        </span>
                      )}
                      {isQualifiedProjected && (
                        <span className="rounded bg-[var(--brand-primary)] px-1.5 py-0.5 text-[9px] font-bold text-white">
                          New Est.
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
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]">
              <MapPin className="h-4 w-4" aria-hidden="true" />
            </div>
            <p className="text-xs font-medium text-[var(--foreground-muted)] sm:text-sm">
              <strong className="font-bold text-[var(--foreground)]">
                {isEstimatedOnlyMode ? "Estimated Feb 2027 view:" : "Pick a county:"}
              </strong>{" "}
              Select a State &amp; County above or click any county on the map to view{" "}
              {isEstimatedOnlyMode
                ? "estimated Level I–IV thresholds and projected lottery odds."
                : "exact Level I–IV thresholds and estimated Feb 2027 comparisons."}
            </p>
          </div>
          {jobTitle && (
            <span className="self-start sm:self-auto shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--background-alt)] px-2.5 py-1 font-mono text-[11px] font-bold text-[var(--foreground-muted)]">
              {socCode} &middot; ${effectiveSalary.toLocaleString()}
            </span>
          )}
        </div>
      )}

      {hasProjectedDataset && (
        <div className="mt-3.5 flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/55 px-3 py-2 text-[11px] font-medium leading-relaxed text-amber-950">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
          <p>
            <strong className="font-bold">Projection notice:</strong> &ldquo;New Est.&rdquo; Feb 2027 dollar floors are modeled from DOL&apos;s published 2026–27 OEWS dataset using a truncated log-normal inversion to the new 34th / ~52nd / ~70th / 88th percentile anchors (FR Doc. 2026-25225). Lottery percentages reuse DHS&apos;s baseline per-tier odds (~61% / ~46% / ~30% / ~15%); actual FY 2028 pool-wide odds will vary with total registrations and employer offers.{" "}
            <Link href="/wage-rule-2027" prefetch={false} className="font-bold text-[var(--brand-primary)] underline underline-offset-2">
              Read rule details &amp; model
            </Link>
          </p>
        </div>
      )}
    </section>
  );
}
