"use client";

import { ArrowRight, X } from "lucide-react";
import { getWageLevelOdds, type WageLevelComparison } from "@/lib/soc";
import { getTierBadgeStyle, type WageData, type WageFeatureProperties } from "./types";

interface LevelRowProps {
  level: 1 | 2 | 3 | 4;
  amount: number;
  projectedAmount?: number;
  activeLevel: number;
  projectedActiveLevel?: number;
  tone: "success" | "primary" | "accent" | "warning";
  estimatedOnly?: boolean;
}

export function LevelRow({
  level,
  amount,
  projectedAmount,
  activeLevel,
  projectedActiveLevel,
  tone,
  estimatedOnly = false,
}: LevelRowProps) {
  const isActive = !estimatedOnly && activeLevel === level;
  const isProjectedActive = projectedActiveLevel === level;
  const isLower = estimatedOnly
    ? (projectedActiveLevel ?? 0) < level && (projectedActiveLevel ?? 0) !== 0
    : activeLevel < level && activeLevel !== 0;

  const activeClasses = {
    success: "border-[#0f9171]/45 bg-[var(--brand-success-bg)]",
    primary: "border-[#2357b5]/40 bg-[var(--brand-primary-muted)]",
    accent: "border-[#d18417]/45 bg-[var(--brand-accent-bg)]",
    warning: "border-[#c94646]/45 bg-[var(--brand-warning-bg)]",
  };

  const badgeClasses = {
    success: "bg-[#0f9171] text-white",
    primary: "bg-[#2357b5] text-white",
    accent: "bg-[#d18417] text-white",
    warning: "bg-[#c94646] text-white",
  };

  const highlightTone = estimatedOnly ? isProjectedActive : isActive;

  return (
    <div
      className={`rounded-lg border px-2.5 py-1.5 transition-colors ${
        highlightTone
          ? activeClasses[tone]
          : isProjectedActive
            ? "border-[var(--brand-primary)]/30 bg-[var(--brand-primary-muted)]/35"
            : "border-transparent bg-[var(--background-alt)]"
      } ${isLower && !isProjectedActive ? "opacity-65" : ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span
            className={`inline-flex items-center justify-center min-w-7 h-5 px-1.5 rounded text-[11px] font-bold ${
              highlightTone
                ? badgeClasses[tone]
                : "bg-white text-[var(--foreground-muted)] border border-[var(--border-subtle)]"
            }`}
          >
            L{level}
          </span>
          {!estimatedOnly && isActive && (
            <span className="text-[10px] font-semibold text-[var(--foreground)]">Active</span>
          )}
          {isProjectedActive && (
            <span className="text-[10px] font-semibold text-[var(--brand-primary)]">Est.</span>
          )}
        </div>
        <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
          {!estimatedOnly && (
            <span
              className={`w-[68px] text-right font-semibold ${
                isActive ? "text-[var(--foreground)] font-bold" : "text-[var(--foreground-muted)]"
              }`}
            >
              ${amount.toLocaleString()}
            </span>
          )}
          {typeof projectedAmount === "number" && projectedAmount > 0 && (
            <span
              className={`w-[72px] text-right font-semibold ${
                isProjectedActive
                  ? estimatedOnly
                    ? "text-[var(--foreground)] font-bold"
                    : "text-[var(--brand-primary)] font-bold"
                  : "text-[var(--foreground-muted)]"
              }`}
            >
              ${projectedAmount.toLocaleString()}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

interface CountyPopupContentProps {
  props: WageFeatureProperties;
  projected: WageData | null;
  effectiveSalary: number;
  hasValidWages: boolean;
  hasValidProjected: boolean;
  level: 0 | 1 | 2 | 3 | 4;
  projectedLevel: 0 | 1 | 2 | 3 | 4;
  comparison: WageLevelComparison | null;
  isEstimatedOnlyMode: boolean;
  onClose?: () => void;
}

export default function CountyPopupContent({
  props,
  projected,
  effectiveSalary,
  hasValidWages,
  hasValidProjected,
  level,
  projectedLevel,
  comparison,
  isEstimatedOnlyMode,
  onClose,
}: CountyPopupContentProps) {
  return (
    <div className={`p-3.5 font-sans bg-white ${isEstimatedOnlyMode ? "min-w-[255px]" : "min-w-[330px]"}`}>
      <div className="mb-3 border-b border-[var(--border-subtle)] pb-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-bold text-[var(--foreground)] text-[15px] leading-tight">{props.c}</h3>
            <span className="text-xs font-medium text-[var(--foreground-muted)]">{props.s}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-xs bg-[var(--background-alt)] px-2 py-0.5 rounded-md text-[var(--foreground)] font-mono font-semibold border border-[var(--border-subtle)] tabular-nums">
              ${effectiveSalary.toLocaleString()}
            </span>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close county details"
                title="Close county details"
                className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--foreground-muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {isEstimatedOnlyMode ? (
          hasValidProjected &&
          effectiveSalary > 0 && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-[var(--brand-primary)]/25 bg-[var(--brand-primary-muted)]/40 px-2.5 py-1.5 text-xs font-semibold">
              <span className="text-[var(--brand-primary)]">Est. Feb 2027</span>
              <span
                className={`inline-flex items-center rounded px-1.5 py-0.5 border text-[11px] ${getTierBadgeStyle(projectedLevel)}`}
              >
                {getWageLevelOdds(projectedLevel)
                  ? `L${projectedLevel} (${getWageLevelOdds(projectedLevel)!.estOdds})`
                  : "Below L1"}
              </span>
            </div>
          )
        ) : (
          hasValidWages &&
          hasValidProjected &&
          comparison &&
          effectiveSalary > 0 && (
            <div className="mt-2 flex items-center justify-between gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--background-alt)] px-2 py-1.5 text-[11px] font-semibold">
              <span
                className={`inline-flex items-center rounded px-1.5 py-0.5 border whitespace-nowrap ${getTierBadgeStyle(level)}`}
              >
                {getWageLevelOdds(level) ? `Now: L${level} (${getWageLevelOdds(level)!.estOdds})` : "Now: <L1"}
              </span>
              <ArrowRight className="h-3 w-3 shrink-0 text-[var(--foreground-muted)]" aria-hidden="true" />
              <span
                className={`inline-flex items-center rounded px-1.5 py-0.5 border whitespace-nowrap ${getTierBadgeStyle(projectedLevel)}`}
              >
                {getWageLevelOdds(projectedLevel)
                  ? `Est.: L${projectedLevel} (${getWageLevelOdds(projectedLevel)!.estOdds})`
                  : "Est.: <L1"}
              </span>
            </div>
          )
        )}
      </div>

      {(isEstimatedOnlyMode ? hasValidProjected : hasValidWages) ? (
        <div className="space-y-1">
          <div className="flex items-center justify-between px-2.5 pb-0.5 text-[11px] font-semibold text-[var(--foreground-muted)]">
            <span>Tier</span>
            <div className="flex items-center gap-3">
              {!isEstimatedOnlyMode && <span className="w-[68px] text-right">Active</span>}
              {hasValidProjected && (
                <span className="w-[72px] text-right text-[var(--brand-primary)]">Est. 2027</span>
              )}
            </div>
          </div>
          <LevelRow
            level={4}
            amount={props.l4}
            projectedAmount={hasValidProjected ? projected?.l4 : undefined}
            activeLevel={level}
            projectedActiveLevel={projectedLevel}
            tone="success"
            estimatedOnly={isEstimatedOnlyMode}
          />
          <LevelRow
            level={3}
            amount={props.l3}
            projectedAmount={hasValidProjected ? projected?.l3 : undefined}
            activeLevel={level}
            projectedActiveLevel={projectedLevel}
            tone="primary"
            estimatedOnly={isEstimatedOnlyMode}
          />
          <LevelRow
            level={2}
            amount={props.l2}
            projectedAmount={hasValidProjected ? projected?.l2 : undefined}
            activeLevel={level}
            projectedActiveLevel={projectedLevel}
            tone="accent"
            estimatedOnly={isEstimatedOnlyMode}
          />
          <LevelRow
            level={1}
            amount={props.l1}
            projectedAmount={hasValidProjected ? projected?.l1 : undefined}
            activeLevel={level}
            projectedActiveLevel={projectedLevel}
            tone="warning"
            estimatedOnly={isEstimatedOnlyMode}
          />
        </div>
      ) : (
        <p className="rounded-lg bg-[var(--background-alt)] px-3 py-2 text-xs font-medium text-[var(--foreground-muted)]">
          {isEstimatedOnlyMode
            ? "Estimated Feb 2027 wage data is unavailable for this occupation in this county."
            : "OEWS wage data is not published for this occupation in this county."}
        </p>
      )}
      <p className="sr-only">
        {props.c}, {props.s}.{" "}
        {isEstimatedOnlyMode && projected
          ? `Estimated Level 1 $${projected.l1.toLocaleString()}, Level 2 $${projected.l2.toLocaleString()}, Level 3 $${projected.l3.toLocaleString()}, Level 4 $${projected.l4.toLocaleString()}.`
          : `Level 1 $${props.l1.toLocaleString()}, Level 2 $${props.l2.toLocaleString()}, Level 3 $${props.l3.toLocaleString()}, Level 4 $${props.l4.toLocaleString()}.`}
      </p>
    </div>
  );
}
