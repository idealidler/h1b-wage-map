"use client";

import { useMemo } from "react";
import { summarizeWageDistribution, summarizeWageImpact } from "@/lib/soc";
import { COLORS, type MapViewMode, type WageData } from "./types";

interface DistributionBarProps {
  wageMapData: Record<string, WageData>;
  projectedMapData: Record<string, WageData>;
  effectiveSalary: number;
  activeMapMode: MapViewMode;
}

function pct(count: number, total: number): number {
  if (total <= 0) return 0;
  return (count / total) * 100;
}

export default function DistributionBar({
  wageMapData,
  projectedMapData,
  effectiveSalary,
  activeMapMode,
}: DistributionBarProps) {
  const hasProjected = Object.keys(projectedMapData).length > 0;
  const isProjectedView = activeMapMode === "projected2027" && hasProjected;

  const distribution = useMemo(() => {
    const source = isProjectedView ? projectedMapData : wageMapData;
    return summarizeWageDistribution(effectiveSalary, Object.values(source));
  }, [effectiveSalary, isProjectedView, projectedMapData, wageMapData]);

  const impact = useMemo(() => {
    if (!hasProjected || effectiveSalary <= 0) return null;
    return summarizeWageImpact(effectiveSalary, wageMapData, projectedMapData);
  }, [effectiveSalary, hasProjected, projectedMapData, wageMapData]);

  if (distribution.totalCounties === 0) return null;

  const tierSegments = [
    { key: "l4", label: "L4", count: distribution.level4, color: COLORS.L4, text: "text-emerald-800" },
    { key: "l3", label: "L3", count: distribution.level3, color: COLORS.L3, text: "text-blue-800" },
    { key: "l2", label: "L2", count: distribution.level2, color: COLORS.L2, text: "text-amber-800" },
    { key: "l1", label: "L1", count: distribution.level1, color: COLORS.L1, text: "text-red-800" },
    { key: "b1", label: "Below L1", count: distribution.belowLevel1, color: COLORS.BELOW_L1, text: "text-slate-600" },
  ];

  const impactSegments =
    impact && impact.totalCounties > 0
      ? [
          { key: "holds", label: "Holds tier", count: impact.holds, color: "#10b981", text: "text-emerald-800" },
          { key: "drop1", label: "−1 tier", count: impact.drop1, color: "#f59e0b", text: "text-amber-800" },
          { key: "drop2", label: "−2+ tiers", count: impact.drop2plus, color: "#ea580c", text: "text-orange-800" },
          { key: "below", label: "Below est. L1", count: impact.dropsBelowL1, color: "#ef4444", text: "text-red-800" },
          { key: "already", label: "Already <L1", count: impact.belowCurrentL1, color: "#cbd5e1", text: "text-slate-600" },
        ]
      : null;

  return (
    <section
      aria-label="National county wage tier distribution"
      className="order-5 sm:order-4 rounded-[var(--radius-surface)] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-3.5 shadow-[var(--shadow-surface)] sm:px-5 sm:py-4 space-y-3"
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--foreground)]">
            {isProjectedView
              ? "Est. Feb 2027 National Distribution"
              : "Current 2026–27 National Distribution"}
          </p>
          <p className="text-[10px] font-medium text-[var(--foreground-muted)]">
            {distribution.totalCounties.toLocaleString()} unweighted U.S. counties (not job volume)
          </p>
        </div>

        <div
          className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-inset ring-slate-200/70"
          role="img"
          aria-label={tierSegments
            .map((seg) => `${seg.label}: ${seg.count.toLocaleString()} counties`)
            .join(", ")}
        >
          {tierSegments.map((seg) =>
            seg.count > 0 ? (
              <div
                key={seg.key}
                style={{ width: `${pct(seg.count, distribution.totalCounties)}%`, backgroundColor: seg.color }}
                title={`${seg.label}: ${seg.count.toLocaleString()} counties (${Math.round(pct(seg.count, distribution.totalCounties))}%)`}
                className="h-full transition-all duration-300"
              />
            ) : null
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-semibold">
          {tierSegments.map((seg) => (
            <span key={seg.key} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: seg.color }} aria-hidden="true" />
              <span className={seg.text}>{seg.label}:</span>
              <span className="font-mono font-bold text-[var(--foreground)]">{seg.count.toLocaleString()}</span>
            </span>
          ))}
        </div>
      </div>

      {impact && impactSegments && (
        <div className="border-t border-[var(--border-subtle)] pt-3 space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--brand-primary)]">
              Est. Feb 2027 Impact Strip (Modeled)
            </p>
            <p className="text-[10px] font-medium text-[var(--foreground-muted)]">
              Tier shift at ${effectiveSalary.toLocaleString()} vs. active 2026–27
            </p>
          </div>

          <div
            className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-inset ring-slate-200/70"
            role="img"
            aria-label={impactSegments
              .map((seg) => `${seg.label}: ${seg.count.toLocaleString()} counties`)
              .join(", ")}
          >
            {impactSegments.map((seg) =>
              seg.count > 0 ? (
                <div
                  key={seg.key}
                  style={{ width: `${pct(seg.count, impact.totalCounties)}%`, backgroundColor: seg.color }}
                  title={`${seg.label}: ${seg.count.toLocaleString()} counties (${Math.round(pct(seg.count, impact.totalCounties))}%)`}
                  className="h-full transition-all duration-300"
                />
              ) : null
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-semibold">
            {impactSegments.map((seg) => (
              <span key={seg.key} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: seg.color }} aria-hidden="true" />
                <span className={seg.text}>{seg.label}:</span>
                <span className="font-mono font-bold text-[var(--foreground)]">{seg.count.toLocaleString()}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
