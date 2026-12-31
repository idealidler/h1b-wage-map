"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Download, Loader2, Pin, Scale, Trash2, X } from "lucide-react";
import {
  buildCountyCompareCsv,
  findCountyWagesByFips,
  getBaseSocCode,
  getLowestQualifyingTier,
  getNextWageTierDelta,
  getWageLevel,
  getWageLevelOdds,
  hasValidWageThresholds,
  type CountyCompareCsvRow,
} from "@/lib/soc";
import { getTierBadgeStyle, padFips, type WageData } from "./types";
import { trackEvent } from "@/lib/analytics";

interface CountyCompareTrayProps {
  socCode: string;
  jobTitle?: string;
  effectiveSalary: number;
  pinnedFips: string[];
  wageMapData: Record<string, WageData>;
  projectedMapData: Record<string, WageData>;
  isProjectedLoading?: boolean;
  rangeMinRaw?: string;
  onRangeMinChange?: (value: string) => void;
  onRemoveFips: (fips: string) => void;
  onClearAll: () => void;
  onSelectCountyFromTray: (stateCode: string, fips: string) => void;
}

export default function CountyCompareTray({
  socCode,
  jobTitle = "",
  effectiveSalary,
  pinnedFips,
  wageMapData,
  projectedMapData,
  isProjectedLoading = false,
  rangeMinRaw: controlledRangeMinRaw,
  onRangeMinChange,
  onRemoveFips,
  onClearAll,
  onSelectCountyFromTray,
}: CountyCompareTrayProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [internalRangeMinRaw, setInternalRangeMinRaw] = useState("");
  const rangeMinRaw = controlledRangeMinRaw ?? internalRangeMinRaw;
  const setRangeMinRaw = (value: string) => {
    if (onRangeMinChange) onRangeMinChange(value);
    else setInternalRangeMinRaw(value);
  };

  const rangeMinSalary = useMemo(() => {
    const cleaned = rangeMinRaw.replace(/[^0-9]/g, "");
    if (!cleaned) return null;
    const parsed = Number.parseInt(cleaned, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [rangeMinRaw]);

  const evalSalary =
    rangeMinSalary !== null
      ? effectiveSalary <= 0
        ? 0
        : Math.min(effectiveSalary, rangeMinSalary)
      : effectiveSalary;

  const entries = useMemo(() => {
    return pinnedFips
      .map((fips) => {
        const current = findCountyWagesByFips(wageMapData, fips);
        if (!current) return null;
        const projected = findCountyWagesByFips(projectedMapData, fips);
        const hasCurrent = hasValidWageThresholds(current);
        const hasProjected = projected ? hasValidWageThresholds(projected) : false;
        const currentLevel = hasCurrent ? getWageLevel(evalSalary, current) : 0;
        const projectedLevel = hasProjected && projected ? getWageLevel(evalSalary, projected) : 0;
        const nextDelta = hasCurrent ? getNextWageTierDelta(evalSalary, current) : null;
        return {
          fips: padFips(fips),
          county: current.c,
          state: current.s,
          current,
          projected,
          hasCurrent,
          hasProjected,
          currentLevel,
          projectedLevel,
          nextDelta,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [evalSalary, pinnedFips, projectedMapData, wageMapData]);

  const currentLowest = useMemo(() => {
    if (entries.length === 0 || evalSalary <= 0) return null;
    return getLowestQualifyingTier(
      entries.map((e) => e.current),
      evalSalary
    );
  }, [entries, evalSalary]);

  const projectedLowest = useMemo(() => {
    if (entries.length === 0 || evalSalary <= 0) return null;
    const projectedList = entries.map((e) => e.projected ?? { l1: 0, l2: 0, l3: 0, l4: 0 });
    return getLowestQualifyingTier(projectedList, evalSalary);
  }, [entries, evalSalary]);

  if (entries.length === 0) return null;

  const handleExportCsv = () => {
    const csvRows: CountyCompareCsvRow[] = entries.map((entry) => ({
      socCode,
      jobTitle,
      salary: evalSalary,
      fips: entry.fips,
      county: entry.county,
      state: entry.state,
      current: entry.current,
      projected: entry.projected,
      currentLevel: entry.currentLevel,
      projectedLevel: entry.projectedLevel,
    }));
    const csv = buildCountyCompareCsv(csvRows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `h1b-wage-compare-${getBaseSocCode(socCode).replace(/[^0-9-]/g, "")}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    trackEvent("compare_csv_exported", {
      soc_code: socCode,
      pinned_count: entries.length,
    });
  };

  const formatTierShort = (level: 0 | 1 | 2 | 3 | 4) => {
    const info = getWageLevelOdds(level);
    return info ? `${info.label} (${info.entries}×)` : "Below L1";
  };

  return (
    <section
      aria-label="Pinned county comparison tray"
      className="card-container border-[var(--color-border-strong)] overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--color-bg-main)] px-4 py-3 border-b border-[var(--color-border)]">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className="flex items-center gap-2 text-left text-sm font-bold text-[var(--color-text-primary)]"
        >
          <Pin className="h-4 w-4 text-[var(--color-brand-primary)]" aria-hidden="true" />
          <span>Compare Pinned Locations ({entries.length}/4)</span>
          <ChevronDown
            className={`h-4 w-4 text-[var(--color-text-muted)] transition-transform ${isOpen ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="btn-secondary btn-sm"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="btn-tertiary btn-sm"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear all
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="p-4 space-y-4">
          {/* Salary-Range Minimum & DHS Multi-Location Callout */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-2.5 rounded-[var(--radius-lg)] border border-[var(--color-brand-primary-border)] bg-[var(--color-brand-primary-muted)] px-3.5 py-2.5 text-xs">
              <Scale className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-brand-primary)]" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-bold text-[var(--color-text-primary)]">
                  Lowest qualifying tier across pinned locations:{" "}
                  {currentLowest ? (
                    <span className={`badge ml-1 ${getTierBadgeStyle(currentLowest.level)}`}>
                      Current: {formatTierShort(currentLowest.level)}
                    </span>
                  ) : (
                    <span className="text-[var(--color-text-secondary)]">Enter salary above</span>
                  )}
                  {projectedLowest && (
                    <span className={`badge ml-1.5 ${getTierBadgeStyle(projectedLowest.level)}`}>
                      Est. 2027: {formatTierShort(projectedLowest.level)}
                    </span>
                  )}
                </p>
                <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                  Under DHS&apos;s weighted selection rule, multi-location registrations must select the lowest qualifying OEWS wage level across all intended worksites and use the bottom of any salary range.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="compare-salary-range-min" className="text-xs font-bold text-[var(--color-text-secondary)] whitespace-nowrap">
                Salary range min:
              </label>
              <div className="relative w-36">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[var(--color-text-muted)]">
                  $
                </span>
                <input
                  id="compare-salary-range-min"
                  type="text"
                  inputMode="numeric"
                  value={rangeMinRaw}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/[^0-9]/g, "");
                    setRangeMinRaw(digits ? Number.parseInt(digits, 10).toLocaleString() : "");
                  }}
                  placeholder={effectiveSalary > 0 ? effectiveSalary.toLocaleString() : "Optional"}
                  className="input-field min-h-[38px] py-1.5 pl-6 pr-2.5 text-base sm:text-xs font-semibold tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Responsive Comparison Table */}
          <p className="text-xs font-medium text-[var(--color-text-muted)] lg:hidden">
            Scroll sideways to view all tiers and gaps
          </p>
          <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--color-border)]">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="table-header-row">
                  <th className="whitespace-nowrap px-3 py-2.5">Location</th>
                  <th className="whitespace-nowrap px-3 py-2.5 text-right">Current Tier</th>
                  <th className="whitespace-nowrap px-3 py-2.5 text-right">Current L1–L4</th>
                  <th className="whitespace-nowrap px-3 py-2.5 text-right text-[var(--color-brand-primary-hover)]">Est. Feb 2027 L1–L4</th>
                  <th className="whitespace-nowrap px-3 py-2.5 text-right">Next Tier Gap</th>
                  <th className="whitespace-nowrap px-3 py-2.5 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)] bg-[var(--color-bg-surface)]">
                {entries.map((entry, idx) => {
                  const isLimiting = currentLowest?.limitingIndices.includes(idx) ?? false;
                  return (
                    <tr
                      key={entry.fips}
                      className={isLimiting && entries.length > 1 ? "bg-[var(--color-warning-bg)]" : "hover:bg-[var(--color-bg-main)]"}
                    >
                      <td className="px-3 py-2.5 align-top">
                        <button
                          type="button"
                          onClick={() => onSelectCountyFromTray(entry.state, entry.fips)}
                          className="text-left font-bold text-[var(--color-text-primary)] hover:text-[var(--color-brand-primary)] hover:underline"
                        >
                          {entry.county}, {entry.state}
                        </button>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)] tabular-nums whitespace-nowrap">
                          <span>FIPS {entry.fips}</span>
                          {isLimiting && entries.length > 1 && (
                            <span className="badge badge-warning">
                              Limiting
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right align-top">
                        <div className="flex flex-col items-end gap-1">
                          <span className={`badge ${getTierBadgeStyle(entry.currentLevel)}`}>
                            {entry.hasCurrent ? formatTierShort(entry.currentLevel) : "—"}
                          </span>
                          {entry.hasProjected && (
                            <span className={`badge ${getTierBadgeStyle(entry.projectedLevel)}`}>
                              Est. {formatTierShort(entry.projectedLevel)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right align-top text-xs text-[var(--color-text-primary)] tabular-nums whitespace-nowrap">
                        {entry.hasCurrent ? (
                          <div className="space-y-0.5">
                            <p>L1 ${entry.current.l1.toLocaleString()} &middot; L2 ${entry.current.l2.toLocaleString()}</p>
                            <p>L3 ${entry.current.l3.toLocaleString()} &middot; L4 ${entry.current.l4.toLocaleString()}</p>
                          </div>
                        ) : (
                          <span className="text-[var(--color-text-muted)]">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right align-top text-xs text-[var(--color-brand-primary-hover)] tabular-nums whitespace-nowrap">
                        {entry.hasProjected && entry.projected ? (
                          <div className="space-y-0.5">
                            <p>L1 ${entry.projected.l1.toLocaleString()} &middot; L2 ${entry.projected.l2.toLocaleString()}</p>
                            <p>L3 ${entry.projected.l3.toLocaleString()} &middot; L4 ${entry.projected.l4.toLocaleString()}</p>
                          </div>
                        ) : isProjectedLoading ? (
                          <span className="inline-flex items-center justify-end gap-1.5 text-[var(--color-text-muted)]">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--color-brand-primary)]" aria-hidden="true" />
                            Loading...
                          </span>
                        ) : (
                          <span className="text-[var(--color-text-muted)]">Unavailable</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right align-top text-xs font-semibold tabular-nums">
                        {!entry.hasCurrent || evalSalary <= 0 ? (
                          <span className="text-[var(--color-text-muted)]">—</span>
                        ) : entry.nextDelta ? (
                          <span>
                            +${entry.nextDelta.gap.toLocaleString()}
                            <span className="block text-xs font-medium text-[var(--color-text-secondary)]">
                              to Level {entry.nextDelta.nextLevel}
                            </span>
                          </span>
                        ) : (
                          <span className="text-[var(--color-wage-l4-text)]">Max tier (L4)</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right align-top">
                        <button
                          type="button"
                          onClick={() => onRemoveFips(entry.fips)}
                          aria-label={`Remove ${entry.county}, ${entry.state} from comparison`}
                          className="btn-icon-sm"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs font-medium text-[var(--color-text-muted)]">
            Evaluated at <span className="font-bold text-[var(--color-text-primary)] tabular-nums">${evalSalary.toLocaleString()}</span> annual base salary. Projected Feb 2027 values are modeled estimates, not official DOL dollar figures.
          </p>
        </div>
      )}
    </section>
  );
}
