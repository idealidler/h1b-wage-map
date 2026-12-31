"use client";

import { ExternalLink, Loader2 } from "lucide-react";
import InfoTooltip from "@/components/InfoTooltip";
import { COLORS, FR_RULE_URL, MAP_COLOR_KEY, type MapViewMode } from "./types";

interface MapModeToolbarProps {
  activeMapMode: MapViewMode;
  isProjectedLoading: boolean;
  onChangeMode: (mode: MapViewMode) => void;
}

export function MapModeToolbar({
  activeMapMode,
  isProjectedLoading,
  onChangeMode,
}: MapModeToolbarProps) {
  const isEstimatedOnlyMode = activeMapMode === "projected2027";

  return (
    <div
      role="region"
      aria-label="Map view mode and color key"
      className="relative z-10 flex flex-col gap-2.5 border-b border-[var(--color-border)] bg-[var(--color-bg-main)] px-4 py-2.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="tablist"
          aria-label="Map dataset view"
          className="inline-flex rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-0.5 shadow-[var(--shadow-xs)]"
        >
          {(
            [
              { id: "current", label: "Active 2026–27", mobileLabel: "Active 26–27" },
              { id: "projected2027", label: "Est. Feb 2027", mobileLabel: "Est. Feb 2027" },
            ] as const
          ).map((tab) => {
            const isActive = activeMapMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeMode(tab.id)}
                className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? tab.id === "current"
                      ? "bg-[var(--color-text-primary)] text-white"
                      : "bg-[var(--color-brand-primary)] text-white"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                {tab.id === "projected2027" && isProjectedLoading && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                )}
                <span className="sm:hidden">{tab.mobileLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {isEstimatedOnlyMode ? (
          <span className="badge badge-warning">
            Modeled estimate
            <InfoTooltip
              label="About Est. Feb 2027 mode"
              align="left"
              placement="bottom"
              content="Gray counties indicate your base salary falls below the modeled Feb 2027 Level I floor (not missing data). Projected values use a truncated log-normal inversion of DOL's 2026–27 OEWS dataset per FR Doc. 2026-25225."
            />
          </span>
        ) : (
          <span className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-[var(--color-text-muted-strong)]">
            Click any county to compare
            <InfoTooltip
              label="About map data"
              align="left"
              placement="bottom"
              content="Counties are colored by the highest official OEWS wage tier your base salary meets. Blank areas (such as Puerto Rico, FIPS 72xxx) have no published OEWS data in this file."
            />
          </span>
        )}
      </div>

      {/* Unified Compact Color Key */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-semibold text-[var(--color-text-primary)]">
        {MAP_COLOR_KEY.map((item) => (
          <span key={item.short} className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-sm"
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
            <span>
              {item.short}{" "}
              <span className="font-normal text-[var(--color-text-muted-strong)] tabular-nums">
                ({item.entries} · {item.odds})
              </span>
            </span>
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[var(--color-text-secondary)]">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-sm border border-[var(--color-border-strong)]"
            style={{ backgroundColor: COLORS.BELOW_L1 }}
            aria-hidden="true"
          />
          <span>&lt;L1</span>
        </span>
        <span
          className="inline-flex items-center gap-1.5 whitespace-nowrap text-[var(--color-text-secondary)]"
          title="Blank areas (including Puerto Rico, FIPS 72xxx) have no published OEWS data in this county file."
        >
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-sm border border-[var(--color-border-strong)]"
            style={{ backgroundColor: COLORS.NONE }}
            aria-hidden="true"
          />
          <span>No data</span>
        </span>
      </div>
    </div>
  );
}

export function DesktopFloatingLegend({ isEstimatedOnlyMode }: { isEstimatedOnlyMode: boolean }) {
  return (
    <div
      role="group"
      aria-label="Estimated registration odds legend"
      className="absolute bottom-10 left-4 z-10 hidden w-56 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-floating)] p-3.5 shadow-[var(--shadow-floating)] backdrop-blur-md lg:block"
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <h4 className="text-xs font-semibold text-[var(--color-text-primary)]">
          {isEstimatedOnlyMode ? "Est. 2027 odds" : "Est. lottery odds"}
        </h4>
        <a
          href={FR_RULE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 text-xs font-semibold text-[var(--color-brand-primary)] hover:underline"
        >
          Rule <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>
      <div className="space-y-1.5">
        {MAP_COLOR_KEY.map((item) => (
          <div key={item.short} className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-2 font-medium text-[var(--color-text-primary)]">
              <span
                className="h-2.5 w-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              {item.label}
              <span className="text-xs text-[var(--color-text-muted)] tabular-nums">{item.entries}</span>
            </span>
            <span className="font-semibold tabular-nums" style={{ color: item.textColor }}>
              {item.odds}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-2.5 border-t border-[var(--color-border)] pt-2 text-xs leading-snug text-[var(--color-text-muted)]">
        Weighted-entry estimates only; not a guarantee of selection.
      </p>
    </div>
  );
}

export function MobileLegend({ isEstimatedOnlyMode }: { isEstimatedOnlyMode: boolean }) {
  return (
    <section
      role="group"
      aria-label="Estimated registration odds legend"
      className="card-container p-3.5 lg:hidden"
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-semibold text-[var(--color-text-primary)]">
          {isEstimatedOnlyMode ? "Est. Feb 2027 lottery odds" : "Estimated lottery odds (1×–4×)"}
        </h4>
        <a
          href={FR_RULE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 shrink-0 text-xs font-semibold text-[var(--color-brand-primary)] hover:underline"
        >
          Rule source <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>
      <div className="mt-2.5 grid grid-cols-4 gap-1.5">
        {MAP_COLOR_KEY.map((item) => (
          <div
            key={item.short}
            className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] px-1.5 py-2 text-center"
          >
            <span className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-[var(--color-text-primary)]">
              <span className="h-2 w-2 rounded-sm shrink-0" style={{ backgroundColor: item.color }} aria-hidden="true" />
              {item.short}
            </span>
            <span className="block text-xs text-[var(--color-text-muted-strong)] tabular-nums">{item.entries}</span>
            <span className="block text-xs font-bold tabular-nums" style={{ color: item.textColor }}>
              {item.odds}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
