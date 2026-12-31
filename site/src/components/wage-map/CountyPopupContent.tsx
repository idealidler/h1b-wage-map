"use client";

import { ArrowRight, X } from "lucide-react";
import { getWageLevelOdds, type WageLevelComparison } from "@/lib/soc";
import { getWageLevelSolidBadgeStyle } from "@/lib/designTokens";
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
    success: "border-[var(--color-wage-l4-border)] bg-[var(--color-wage-l4-bg)]",
    primary: "border-[var(--color-wage-l3-border)] bg-[var(--color-wage-l3-bg)]",
    accent: "border-[var(--color-wage-l2-border)] bg-[var(--color-wage-l2-bg)]",
    warning: "border-[var(--color-wage-l1-border)] bg-[var(--color-wage-l1-bg)]",
  };

  const highlightTone = estimatedOnly ? isProjectedActive : isActive;
  const solidBadgeStyle = highlightTone ? getWageLevelSolidBadgeStyle(level) : undefined;

  return (
    <div
      className={`rounded-[var(--radius-md)] border px-2.5 py-1.5 transition-colors ${
        highlightTone
          ? activeClasses[tone]
          : isProjectedActive
            ? "border-[var(--color-brand-primary-border)] bg-[var(--color-brand-primary-muted)]"
            : "border-transparent bg-[var(--color-bg-main)]"
      } ${isLower && !isProjectedActive ? "opacity-70" : ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span
            style={solidBadgeStyle}
            className={`inline-flex items-center justify-center min-w-7 h-5 px-1.5 rounded-[var(--radius-xs)] text-xs font-bold ${
              highlightTone
                ? "border"
                : "bg-[var(--color-bg-surface)] text-[var(--color-text-secondary)] border border-[var(--color-border)]"
            }`}
          >
            L{level}
          </span>
          {!estimatedOnly && isActive && (
            <span className="text-xs font-semibold text-[var(--color-text-primary)]">Active</span>
          )}
          {isProjectedActive && (
            <span className="text-xs font-semibold text-[var(--color-brand-primary)]">Est.</span>
          )}
        </div>
        <div className="flex items-center gap-3 text-xs tabular-nums">
          {!estimatedOnly && (
            <span
              className={`w-[70px] text-right font-semibold ${
                isActive ? "text-[var(--color-text-primary)] font-bold" : "text-[var(--color-text-secondary)]"
              }`}
            >
              ${amount.toLocaleString()}
            </span>
          )}
          {typeof projectedAmount === "number" && projectedAmount > 0 && (
            <span
              className={`w-[74px] text-right font-semibold ${
                isProjectedActive
                  ? estimatedOnly
                    ? "text-[var(--color-text-primary)] font-bold"
                    : "text-[var(--color-brand-primary)] font-bold"
                  : "text-[var(--color-text-secondary)]"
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
    <div className={`p-3.5 font-sans bg-[var(--color-bg-surface)] ${isEstimatedOnlyMode ? "min-w-[260px]" : "min-w-[336px]"}`}>
      <div className="mb-3 border-b border-[var(--color-border)] pb-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-bold text-[var(--color-text-primary)] text-base leading-tight">{props.c}</h3>
            <span className="text-xs font-medium text-[var(--color-text-muted)]">{props.s}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-xs bg-[var(--color-bg-main)] px-2 py-0.5 rounded-[var(--radius-sm)] text-[var(--color-text-primary)] font-semibold border border-[var(--color-border)] tabular-nums">
              ${effectiveSalary.toLocaleString()}
            </span>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close county details"
                title="Close county details"
                className="btn-icon-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {isEstimatedOnlyMode ? (
          hasValidProjected &&
          effectiveSalary > 0 && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--color-brand-primary-border)] bg-[var(--color-brand-primary-muted)] px-2.5 py-1.5 text-xs font-semibold">
              <span className="text-[var(--color-brand-primary-hover)]">Est. Feb 2027</span>
              <span
                className={`badge ${getTierBadgeStyle(projectedLevel)}`}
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
            <div className="mt-2 flex items-center justify-between gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] px-2 py-1.5 text-xs font-semibold">
              <span
                className={`badge whitespace-nowrap ${getTierBadgeStyle(level)}`}
              >
                {getWageLevelOdds(level) ? `Now: L${level} (${getWageLevelOdds(level)!.estOdds})` : "Now: <L1"}
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
              <span
                className={`badge whitespace-nowrap ${getTierBadgeStyle(projectedLevel)}`}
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
          <div className="flex items-center justify-between px-2.5 pb-0.5 text-xs font-semibold text-[var(--color-text-muted)]">
            <span>Tier</span>
            <div className="flex items-center gap-3">
              {!isEstimatedOnlyMode && <span className="w-[70px] text-right">Active</span>}
              {hasValidProjected && (
                <span className="w-[74px] text-right text-[var(--color-brand-primary)]">Est. 2027</span>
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
        <p className="rounded-[var(--radius-md)] bg-[var(--color-bg-main)] px-3 py-2 text-xs font-medium text-[var(--color-text-secondary)]">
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
