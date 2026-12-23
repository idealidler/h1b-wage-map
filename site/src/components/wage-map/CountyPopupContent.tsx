"use client";

import { ArrowRight } from "lucide-react";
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
    success: "border-[var(--brand-success)] bg-emerald-50/50",
    primary: "border-[var(--brand-primary)] bg-[var(--brand-primary-muted)]",
    accent: "border-[var(--brand-accent)] bg-amber-50/50",
    warning: "border-[var(--brand-warning)] bg-red-50/50",
  };

  const badgeClasses = {
    success: "bg-[var(--brand-success)] text-white shadow-sm",
    primary: "bg-[var(--brand-primary)] text-white shadow-sm",
    accent: "bg-[var(--brand-accent)] text-white shadow-sm",
    warning: "bg-[var(--brand-warning)] text-white shadow-sm",
  };

  const highlightTone = estimatedOnly ? isProjectedActive : isActive;

  return (
    <div
      className={`rounded-lg border px-2 py-1.5 transition-all duration-200 ${
        highlightTone
          ? `${activeClasses[tone]} ring-1 ring-[var(--border-subtle)] shadow-sm`
          : isProjectedActive
            ? "border-[var(--brand-primary)]/40 bg-[var(--brand-primary-muted)]/30"
            : "border-transparent bg-[var(--background-alt)]"
      } ${isLower && !isProjectedActive ? "opacity-65" : ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span
            className={`inline-flex items-center justify-center min-w-7 h-5 px-1.5 rounded text-[10px] font-bold ${
              highlightTone
                ? badgeClasses[tone]
                : "bg-white text-[var(--foreground-muted)] border border-[var(--border-subtle)]"
            }`}
          >
            L{level}
          </span>
          {!estimatedOnly && isActive && (
            <span className="text-[9px] font-bold uppercase tracking-wide text-[var(--foreground)]">Now</span>
          )}
          {isProjectedActive && (
            <span className="text-[9px] font-bold uppercase tracking-wide text-[var(--brand-primary)]">
              New Est.
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px]">
          {!estimatedOnly && (
            <span
              className={`w-[62px] text-right font-bold ${
                isActive ? "text-[var(--foreground)]" : "text-[var(--foreground-muted)]"
              }`}
            >
              ${amount.toLocaleString()}
            </span>
          )}
          {typeof projectedAmount === "number" && projectedAmount > 0 && (
            <span
              className={`w-[68px] text-right font-bold ${
                isProjectedActive
                  ? estimatedOnly
                    ? "text-[var(--foreground)]"
                    : "text-[var(--brand-primary)]"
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
}: CountyPopupContentProps) {
  return (
    <div className={`p-2.5 font-sans bg-white ${isEstimatedOnlyMode ? "min-w-[245px]" : "min-w-[325px]"}`}>
      <div className="mb-3 border-b border-[var(--border-subtle)] pb-2.5">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">
          {isEstimatedOnlyMode ? "Estimated Feb 2027" : "Selected geography"}
        </p>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-bold text-[var(--foreground)] text-[16px] leading-tight">{props.c}</h3>
            <span className="text-[12px] font-medium text-[var(--foreground-muted)]">{props.s}</span>
          </div>
          <span className="text-[11px] bg-[var(--surface-muted)] px-2 py-0.5 rounded-md text-[var(--foreground)] font-mono font-bold border border-[var(--border-subtle)] shrink-0">
            ${effectiveSalary.toLocaleString()}
          </span>
        </div>

        {isEstimatedOnlyMode ? (
          hasValidProjected &&
          effectiveSalary > 0 && (
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-blue-200/80 bg-[var(--brand-primary-muted)]/35 px-2.5 py-1.5 text-[11px] font-bold">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                New Est. Tier
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 border ${getTierBadgeStyle(projectedLevel)}`}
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
            <div className="mt-2.5 flex items-center justify-between gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--background-alt)] px-2 py-1.5 text-[11px] font-bold">
              <span
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 border whitespace-nowrap ${getTierBadgeStyle(level)}`}
              >
                {getWageLevelOdds(level) ? `Now: L${level} (${getWageLevelOdds(level)!.estOdds})` : "Now: <L1"}
              </span>
              <ArrowRight className="h-3 w-3 shrink-0 text-[var(--foreground-muted)]" aria-hidden="true" />
              <span
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 border whitespace-nowrap ${getTierBadgeStyle(projectedLevel)}`}
              >
                {getWageLevelOdds(projectedLevel)
                  ? `New Est.: L${projectedLevel} (${getWageLevelOdds(projectedLevel)!.estOdds})`
                  : "New Est.: <L1"}
              </span>
            </div>
          )
        )}
      </div>

      {(isEstimatedOnlyMode ? hasValidProjected : hasValidWages) ? (
        <div className="space-y-1">
          <div className="flex items-center justify-between px-2 pb-0.5 text-[9px] font-bold uppercase tracking-wider text-[var(--foreground-muted)]">
            <span>Tier</span>
            <div className="flex items-center gap-3">
              {!isEstimatedOnlyMode && <span className="w-[62px] text-right">Current</span>}
              {hasValidProjected && (
                <span className="w-[68px] text-right text-[var(--brand-primary)]">New Est.</span>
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
        <p className="rounded-xl bg-[var(--background-alt)] px-3 py-2 text-xs font-medium text-[var(--foreground-muted)]">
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
