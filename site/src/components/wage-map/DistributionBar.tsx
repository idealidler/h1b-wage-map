"use client";

import { useMemo } from "react";
import { summarizeWageDistribution, summarizeWageImpact } from "@/lib/soc";
import InfoTooltip from "@/components/InfoTooltip";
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
    { key: "l4", label: "Level IV", count: distribution.level4, color: COLORS.L4, text: "text-[var(--color-wage-l4-text)]" },
    { key: "l3", label: "Level III", count: distribution.level3, color: COLORS.L3, text: "text-[var(--color-wage-l3-text)]" },
    { key: "l2", label: "Level II", count: distribution.level2, color: COLORS.L2, text: "text-[var(--color-wage-l2-text)]" },
    { key: "l1", label: "Level I", count: distribution.level1, color: COLORS.L1, text: "text-[var(--color-wage-l1-text)]" },
    { key: "b1", label: "Below L1", count: distribution.belowLevel1, color: COLORS.BELOW_L1, text: "text-[var(--color-wage-below-text)]" },
  ];

  const impactSegments =
    impact && impact.totalCounties > 0
      ? [
          { key: "holds", label: "Holds tier", count: impact.holds, color: COLORS.L4, text: "text-[var(--color-wage-l4-text)]" },
          { key: "drop1", label: "-1 tier", count: impact.drop1, color: COLORS.L2, text: "text-[var(--color-wage-l2-text)]" },
          { key: "drop2", label: "-2+ tiers", count: impact.drop2plus, color: COLORS.DROP_MAJOR, text: "text-[var(--color-wage-drop-major-text)]" },
          { key: "below", label: "Below est. L1", count: impact.dropsBelowL1, color: COLORS.L1, text: "text-[var(--color-wage-l1-text)]" },
          { key: "already", label: "Already <L1", count: impact.belowCurrentL1, color: COLORS.BELOW_L1, text: "text-[var(--color-wage-below-text)]" },
        ]
      : null;

  return (
    <section
      aria-label="National county wage tier distribution"
      className="card-container p-4 sm:px-5 sm:py-4 space-y-3"
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <div className="flex items-center gap-1">
            <h3 className="text-xs font-semibold text-[var(--color-text-primary)]">
              {isProjectedView
                ? "Est. Feb 2027 county distribution"
                : "Active 2026–27 county distribution"}
            </h3>
            <InfoTooltip
              label="About unweighted county distribution"
              content="Each bar segment counts U.S. counties equally regardless of population or H-1B filing volume. Use this to see broad geographic affordability across the country."
            />
          </div>
          <p className="text-xs font-medium text-[var(--color-text-muted)] tabular-nums">
            {distribution.totalCounties.toLocaleString()} unweighted counties
          </p>
        </div>

        <div
          className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--color-bg-subtle)] ring-1 ring-inset ring-[var(--color-border)]"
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

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          {tierSegments.map((seg) => (
            <span key={seg.key} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: seg.color }} aria-hidden="true" />
              <span className={`font-medium ${seg.text}`}>{seg.label}:</span>
              <span className="font-semibold text-[var(--color-text-primary)] tabular-nums">
                {seg.count.toLocaleString()}
              </span>
            </span>
          ))}
        </div>
      </div>

      {impact && impactSegments && (
        <div className="border-t border-[var(--color-border)] pt-3 space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className="text-xs font-semibold text-[var(--color-brand-primary)]">
              Projected Feb 2027 tier impact (modeled)
            </p>
            <p className="text-xs font-medium text-[var(--color-text-muted)] tabular-nums">
              Compared against active 2026–27 at ${effectiveSalary.toLocaleString()}
            </p>
          </div>

          <div
            className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-bg-subtle)] ring-1 ring-inset ring-[var(--color-border)]"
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

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            {impactSegments.map((seg) => (
              <span key={seg.key} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: seg.color }} aria-hidden="true" />
                <span className={`font-medium ${seg.text}`}>{seg.label}:</span>
                <span className="font-semibold text-[var(--color-text-primary)] tabular-nums">
                  {seg.count.toLocaleString()}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
