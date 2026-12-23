"use client";

import { ExternalLink, Info, Loader2 } from "lucide-react";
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
      className="order-3 sm:order-2 flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] bg-white px-3 py-2.5 shadow-[var(--shadow-surface)]"
    >
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Map dataset view"
            className="grid w-full grid-cols-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--background-alt)] p-0.5 sm:inline-flex sm:w-auto"
          >
            {(
              [
                { id: "current", label: "Current (2026–27)", mobileLabel: "Current" },
                { id: "projected2027", label: "Est. Feb 2027", mobileLabel: "Est. 2027" },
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
                  className={`inline-flex min-h-[34px] sm:min-h-[30px] items-center justify-center gap-1.5 rounded-md px-3 py-1 text-[11px] font-bold transition-all whitespace-nowrap ${
                    isActive
                      ? tab.id === "current"
                        ? "bg-white text-[var(--foreground)] shadow-sm"
                        : "bg-[var(--brand-primary)] text-white shadow-sm"
                      : "text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {tab.id === "projected2027" && isProjectedLoading && (
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  )}
                  <span className="sm:hidden">{tab.mobileLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {isEstimatedOnlyMode && (
            <span className="inline-flex items-center gap-1 rounded-md border border-amber-300/90 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-950">
              Projected estimate
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] font-semibold text-[var(--foreground)]">
          {MAP_COLOR_KEY.map((item) => (
            <span key={item.short} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span>
                {item.label} <span className="text-[var(--foreground-muted)]">({item.entries})</span>
              </span>
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[var(--foreground-muted)]">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-sm border border-slate-400/60"
              style={{ backgroundColor: COLORS.BELOW_L1 }}
              aria-hidden="true"
            />
            <span>Below L1</span>
          </span>
          <span
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-[var(--foreground-muted)]"
            title="Blank areas (including Puerto Rico, FIPS 72xxx) have no published OEWS data in this county file."
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-sm border border-slate-300"
              style={{ backgroundColor: COLORS.NONE }}
              aria-hidden="true"
            />
            <span>No data*</span>
          </span>
        </div>
      </div>

      {isEstimatedOnlyMode ? (
        <div className="flex items-start gap-2 rounded-lg border border-blue-200/80 bg-[var(--brand-primary-muted)]/35 px-2.5 py-1.5 text-[11px] font-medium leading-snug text-[var(--foreground)]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
          <p>
            <strong className="font-bold">Reading this map:</strong>{" "}
            <span className="font-semibold text-slate-700">Gray counties</span> mean your salary falls below the{" "}
            <strong className="font-semibold">estimated Level I</strong> floor (not missing data)—click any county to see exact estimated cutoffs.{" "}
            <span className="text-[var(--foreground-muted)]">*Blank areas (including Puerto Rico, 72xxx) have no published OEWS data in this county file.</span>
          </p>
        </div>
      ) : (
        <p className="text-[10px] font-medium text-[var(--foreground-muted)]">
          *Blank/off-white areas (including Puerto Rico municipios, FIPS 72xxx) have no published OEWS data in this county file.
        </p>
      )}
    </div>
  );
}

export function DesktopFloatingLegend({ isEstimatedOnlyMode }: { isEstimatedOnlyMode: boolean }) {
  return (
    <div
      role="group"
      aria-label="Estimated registration odds legend"
      className="absolute bottom-6 left-4 right-auto z-10 hidden w-64 max-w-64 rounded-[var(--radius-surface)] border border-[var(--border-subtle)] bg-[var(--surface-floating)] p-4 shadow-[var(--shadow-floating)] backdrop-blur-xl lg:block"
    >
      <h4 className="mb-1 text-xs font-bold text-[var(--foreground)] sm:text-[13px]">
        {isEstimatedOnlyMode ? "Est. Feb 2027 Lottery Odds" : "Estimated Registration Odds"}
      </h4>
      <p className="mb-2 text-[10px] leading-relaxed text-[var(--foreground-muted)] sm:mb-3 sm:text-[11px]">
        {isEstimatedOnlyMode
          ? "Uses DHS baseline odds per entry tier (1x–4x) with projected Feb 2027 wage floors."
          : "Estimates based on the H-1B registration rule's weighted entries, not a guarantee of selection."}
      </p>
      <div className="grid grid-cols-2 gap-2 sm:block sm:space-y-2.5">
        {MAP_COLOR_KEY.map((item) => (
          <div
            key={item.short}
            className="group flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--background-alt)] p-2 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0"
          >
            <div className="flex items-center gap-2.5">
              <span
                className="h-3 w-3 shrink-0 rounded-md shadow-sm"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span className="text-xs font-bold text-[var(--foreground)] sm:text-[13px]">
                {item.short}{" "}
                <span className="ml-1 text-[10px] font-medium text-[var(--foreground-muted)] sm:text-xs">
                  {item.entries}
                </span>
              </span>
            </div>
            <span className="text-[12px] font-bold" style={{ color: item.textColor }}>
              {item.odds}
            </span>
          </div>
        ))}
      </div>
      <a
        href={FR_RULE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-[var(--brand-primary)] hover:underline sm:mt-3 sm:text-[11px]"
      >
        Read the registration rule <ExternalLink className="h-3 w-3" aria-hidden="true" />
      </a>
    </div>
  );
}

export function MobileLegend({ isEstimatedOnlyMode }: { isEstimatedOnlyMode: boolean }) {
  return (
    <section
      role="group"
      aria-label="Estimated registration odds legend"
      className="order-5 rounded-[var(--radius-surface)] border border-[var(--border-subtle)] bg-[var(--surface-floating)] p-3 shadow-[var(--shadow-surface)] lg:hidden"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="text-xs font-bold text-[var(--foreground)]">
            {isEstimatedOnlyMode ? "Est. Feb 2027 lottery odds" : "Estimated registration odds"}
          </h4>
          <p className="mt-1 text-[10px] leading-relaxed text-[var(--foreground-muted)]">
            {isEstimatedOnlyMode
              ? "Baseline DHS odds per tier with estimated Feb 2027 wage floors."
              : "Weighted-entry estimates, not a guarantee of selection."}
          </p>
        </div>
        <a
          href={FR_RULE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 text-[10px] font-bold text-[var(--brand-primary)] underline underline-offset-2"
        >
          Rule source
        </a>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {MAP_COLOR_KEY.map((item) => (
          <div
            key={item.short}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--background-alt)] px-1.5 py-2 text-center"
          >
            <span className="inline-flex items-center justify-center gap-1 text-[11px] font-bold text-[var(--foreground)]">
              <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: item.color }} aria-hidden="true" />
              {item.short}
            </span>
            <span className="mt-0.5 block text-[10px] font-medium text-[var(--foreground-muted)]">
              {item.entries}
            </span>
            <span className="mt-1 block font-mono text-[11px] font-bold" style={{ color: item.textColor }}>
              {item.odds}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
