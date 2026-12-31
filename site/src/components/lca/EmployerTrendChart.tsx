"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { motion } from "framer-motion";
import { foldToAsciiUpper, type YearlyTrendPoint } from "@/lib/soc";

interface TrendTitleOption {
  title: string;
  total: number;
}

interface EmployerTrendChartProps {
  trendSeries: YearlyTrendPoint[];
  trendTitleOptions: TrendTitleOption[];
  trendJobTitle: string;
  onChangeTrendJobTitle: (title: string) => void;
  companyAllYearsTotal: number;
  hoveredTrendYear: number | null;
  pinnedTrendYear: number | null;
  onHoverTrendYear: (year: number | null) => void;
  onTogglePinTrendYear: (year: number) => void;
  onClearTrendFocus: () => void;
  dropdownOpen: boolean;
  onToggleDropdown: (open: boolean) => void;
  dropdownRef: React.RefObject<HTMLDivElement | null>;
  dropdownTriggerRef?: React.RefObject<HTMLButtonElement | null>;
  chartRef: React.RefObject<HTMLDivElement | null>;
  isYearFiltered?: boolean;
}

export default function EmployerTrendChart({
  trendSeries,
  trendTitleOptions,
  trendJobTitle,
  onChangeTrendJobTitle,
  companyAllYearsTotal,
  hoveredTrendYear,
  pinnedTrendYear,
  onHoverTrendYear,
  onTogglePinTrendYear,
  onClearTrendFocus,
  dropdownOpen,
  onToggleDropdown,
  dropdownRef,
  dropdownTriggerRef,
  chartRef,
  isYearFiltered = false,
}: EmployerTrendChartProps) {
  const idBase = useId();
  const gradientId = `trend-area-${idBase.replace(/:/g, "")}`;
  const listboxId = `${idBase}-trend-title-listbox`;
  const [trendTitleQuery, setTrendTitleQuery] = useState("");
  const [activeOptionIndex, setActiveOptionIndex] = useState(-1);
  const [prevDropdownOpen, setPrevDropdownOpen] = useState(dropdownOpen);
  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  if (prevDropdownOpen !== dropdownOpen) {
    setPrevDropdownOpen(dropdownOpen);
    if (!dropdownOpen) {
      setTrendTitleQuery("");
      setActiveOptionIndex(-1);
    }
  }

  // Plot chronologically left-to-right (oldest FY -> newest FY)
  const orderedSeries = useMemo(
    () => [...trendSeries].sort((a, b) => a.year - b.year),
    [trendSeries]
  );

  const matchedTrendTitleOptions = useMemo(() => {
    const query = foldToAsciiUpper(trendTitleQuery);
    return query
      ? trendTitleOptions.filter((item) => foldToAsciiUpper(item.title).includes(query))
      : trendTitleOptions;
  }, [trendTitleOptions, trendTitleQuery]);

  const filteredTrendTitleOptions = useMemo(
    () => matchedTrendTitleOptions.slice(0, 40),
    [matchedTrendTitleOptions]
  );
  const hiddenTrendTitleCount = Math.max(0, matchedTrendTitleOptions.length - filteredTrendTitleOptions.length);

  const dropdownOptionValues = useMemo(
    () => ["all", ...filteredTrendTitleOptions.map((item) => item.title)],
    [filteredTrendTitleOptions]
  );

  useEffect(() => {
    if (!dropdownOpen || activeOptionIndex < 0) return;
    optionRefs.current[activeOptionIndex]?.scrollIntoView({ block: "nearest" });
  }, [activeOptionIndex, dropdownOpen]);

  const trendTotal = useMemo(
    () => orderedSeries.reduce((sum, point) => sum + point.filings, 0),
    [orderedSeries]
  );

  const trendMax = useMemo(
    () => Math.max(1, ...orderedSeries.map((point) => point.filings)),
    [orderedSeries]
  );

  const activeTrendYear = pinnedTrendYear ?? hoveredTrendYear;

  const topPadPct = 22;
  const bottomYPct = 88;
  const usablePct = bottomYPct - topPadPct;
  const count = orderedSeries.length;
  const coords = orderedSeries.map((point, idx) => {
    const xPct = ((idx + 0.5) / count) * 100;
    const yPct =
      trendMax > 0 ? bottomYPct - (point.filings / trendMax) * usablePct : bottomYPct;
    const sharePct =
      trendTotal > 0 ? Math.round((point.filings / trendTotal) * 1000) / 10 : 0;
    return { ...point, xPct, yPct, sharePct };
  });
  const linePoints = coords.map((c) => `${c.xPct},${c.yPct}`).join(" ");
  const areaPoints =
    coords.length > 0
      ? `${coords[0].xPct},${bottomYPct} ${linePoints} ${coords[coords.length - 1].xPct},${bottomYPct}`
      : "";

  const selectTitle = (title: string) => {
    onChangeTrendJobTitle(title);
    onToggleDropdown(false);
    setTrendTitleQuery("");
    setActiveOptionIndex(-1);
    onClearTrendFocus();
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const optionCount = dropdownOptionValues.length;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (optionCount > 0) {
        setActiveOptionIndex((current) => (current + 1) % optionCount);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (optionCount > 0) {
        setActiveOptionIndex((current) => (current <= 0 ? optionCount - 1 : current - 1));
      }
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target =
        activeOptionIndex >= 0 && activeOptionIndex < optionCount
          ? dropdownOptionValues[activeOptionIndex]
          : filteredTrendTitleOptions[0]?.title ??
            (trendTitleQuery.trim() === "" ? "all" : undefined);
      if (target !== undefined) selectTitle(target);
    }
  };

  return (
    <motion.section
      id="historical-filing-trend-panel"
      role="region"
      aria-label="Historical filing trend"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.18 }}
    >
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--background-alt)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--brand-primary)]">
              Historical Filing Trend
            </p>
            <h4 className="mt-0.5 break-words text-base font-bold text-[var(--foreground)]">
              {trendJobTitle === "all" ? "All job titles" : trendJobTitle} &middot;{" "}
              <span className="font-mono text-[var(--brand-primary)]">
                {trendTotal.toLocaleString()}
              </span>{" "}
              total filing{trendTotal !== 1 ? "s" : ""}
            </h4>
            {isYearFiltered && (
              <p className="mt-0.5 text-[11px] font-medium text-[var(--foreground-muted)]">
                Chart always displays all available years for comparison.
              </p>
            )}
          </div>

          <div className="relative w-full sm:w-80 shrink-0" ref={dropdownRef}>
            <button
              ref={dropdownTriggerRef}
              type="button"
              aria-expanded={dropdownOpen}
              aria-controls="trend-title-dropdown"
              aria-label="Filter trend by job title"
              onClick={() => {
                onToggleDropdown(!dropdownOpen);
                if (!dropdownOpen) {
                  setTimeout(() => inputRef.current?.focus(), 0);
                }
              }}
              className="flex min-h-11 sm:min-h-10 w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-white px-3 py-2 text-left text-xs font-semibold text-[var(--foreground)] transition-colors hover:border-[var(--brand-primary)]"
            >
              <span className="truncate">
                <span className="text-[var(--foreground-muted)] font-bold">Job title: </span>
                {trendJobTitle === "all"
                  ? `All job titles (${companyAllYearsTotal.toLocaleString()})`
                  : trendJobTitle}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[var(--foreground-muted)] transition-transform ${
                  dropdownOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {dropdownOpen && (
              <div
                id="trend-title-dropdown"
                className="absolute right-0 top-full z-40 mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-white p-2 shadow-xl"
              >
                <div className="relative mb-1.5">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--foreground-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    ref={inputRef}
                    type="text"
                    role="combobox"
                    aria-expanded={dropdownOpen}
                    aria-controls={listboxId}
                    aria-autocomplete="list"
                    aria-activedescendant={
                      activeOptionIndex >= 0 && activeOptionIndex < dropdownOptionValues.length
                        ? `${idBase}-trend-option-${activeOptionIndex}`
                        : undefined
                    }
                    enterKeyHint="search"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    value={trendTitleQuery}
                    onChange={(e) => {
                      setTrendTitleQuery(e.target.value);
                      setActiveOptionIndex(-1);
                    }}
                    onKeyDown={handleInputKeyDown}
                    placeholder="Search job titles..."
                    aria-label="Search job titles in trend dropdown"
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--background-alt)] py-2 sm:py-1.5 pl-8 pr-3 text-base sm:text-xs font-medium text-[var(--foreground)] outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                  />
                </div>
                <ul
                  id={listboxId}
                  role="listbox"
                  aria-label="Job titles"
                  className="max-h-[min(240px,35dvh)] overflow-y-auto overscroll-contain divide-y divide-[var(--border-subtle)]"
                >
                  <li role="none">
                    <button
                      ref={(el) => {
                        optionRefs.current[0] = el;
                      }}
                      id={`${idBase}-trend-option-0`}
                      type="button"
                      role="option"
                      aria-selected={trendJobTitle === "all"}
                      onClick={() => selectTitle("all")}
                      className={`flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left text-xs transition-colors ${
                        trendJobTitle === "all"
                          ? "bg-[var(--brand-primary-muted)] font-bold text-[var(--brand-primary)]"
                          : activeOptionIndex === 0
                            ? "bg-[var(--background-alt)] font-semibold text-[var(--foreground)]"
                            : "font-semibold text-[var(--foreground)] hover:bg-[var(--background-alt)]"
                      }${activeOptionIndex === 0 ? " ring-2 ring-inset ring-[var(--brand-primary)]/40" : ""}`}
                    >
                      <span>All job titles</span>
                      <span className="font-mono text-[11px] text-[var(--foreground-muted)]">
                        {companyAllYearsTotal.toLocaleString()}
                      </span>
                    </button>
                  </li>
                  {filteredTrendTitleOptions.map((item, idx) => {
                    const optionIndex = idx + 1;
                    const isActive = activeOptionIndex === optionIndex;
                    const isSelected = trendJobTitle === item.title;
                    return (
                      <li key={item.title} role="none">
                        <button
                          ref={(el) => {
                            optionRefs.current[optionIndex] = el;
                          }}
                          id={`${idBase}-trend-option-${optionIndex}`}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => selectTitle(item.title)}
                          className={`flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left text-xs transition-colors ${
                            isSelected
                              ? "bg-[var(--brand-primary-muted)] font-bold text-[var(--brand-primary)]"
                              : isActive
                                ? "bg-[var(--background-alt)] font-medium text-[var(--foreground)]"
                                : "font-medium text-[var(--foreground)] hover:bg-[var(--background-alt)]"
                          }${isActive ? " ring-2 ring-inset ring-[var(--brand-primary)]/40" : ""}`}
                        >
                          <span className="truncate">{item.title}</span>
                          <span className="shrink-0 font-mono text-[11px] text-[var(--foreground-muted)]">
                            {item.total.toLocaleString()}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                  {hiddenTrendTitleCount > 0 && (
                    <li role="presentation" className="px-2.5 py-2 text-center text-[11px] font-medium text-[var(--foreground-muted)]">
                      Showing top 40 of {matchedTrendTitleOptions.length.toLocaleString()} titles. Refine search to see more.
                    </li>
                  )}
                  {filteredTrendTitleOptions.length === 0 && (
                    <li role="presentation" className="px-2.5 py-4 text-center text-xs text-[var(--foreground-muted)]">
                      No matching job titles
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        </div>

        {coords.length > 0 && (
          <div
            ref={chartRef}
            className="rounded-xl border border-[var(--border-subtle)] bg-white px-3 pt-4 pb-3 sm:px-5 sm:pt-5 sm:pb-4"
          >
            <div
              className="relative h-44 w-full select-none"
              role="img"
              aria-label={`Filing trend line chart: ${coords
                .map((c) => `FY ${c.year}: ${c.filings.toLocaleString()} filings`)
                .join(", ")}`}
              onMouseLeave={() => onHoverTrendYear(null)}
            >
              {[topPadPct, topPadPct + usablePct / 2, bottomYPct].map((yVal) => (
                <div
                  key={yVal}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-slate-200/90"
                  style={{ top: `${yVal}%` }}
                />
              ))}

              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--brand-primary)" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="var(--brand-primary)" stopOpacity="0.01" />
                  </linearGradient>
                </defs>
                {coords.length > 1 && (
                  <>
                    <polygon points={areaPoints} fill={`url(#${gradientId})`} />
                    <polyline
                      points={linePoints}
                      fill="none"
                      stroke="var(--brand-primary)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </>
                )}
              </svg>

              {coords.map((point, idx) => {
                const isActive = activeTrendYear === point.year;
                const isLeftEdge = idx === 0 && count > 2;
                const isRightEdge = idx === count - 1 && count > 2;
                const tooltipAlignClass = isLeftEdge
                  ? "left-0 translate-x-0"
                  : isRightEdge
                    ? "right-0 translate-x-0"
                    : "left-1/2 -translate-x-1/2";

                return (
                  <div key={point.year}>
                    {isActive && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-[10%] bottom-[12%] border-l border-dashed border-[var(--brand-primary)]/40"
                        style={{ left: `${point.xPct}%` }}
                      />
                    )}

                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute -translate-x-1/2 whitespace-nowrap font-mono text-[11px] font-bold transition-opacity ${
                        isActive ? "opacity-0" : "text-[var(--foreground)] opacity-100"
                      }`}
                      style={{
                        left: `${point.xPct}%`,
                        top: `calc(${point.yPct}% - 22px)`,
                      }}
                    >
                      {point.filings.toLocaleString()}
                    </span>

                    <div
                      className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
                      style={{ left: `${point.xPct}%`, top: `${point.yPct}%` }}
                    >
                      {isActive && (
                        <div
                          role="tooltip"
                          className={`pointer-events-none absolute bottom-full mb-2.5 z-30 whitespace-nowrap rounded-lg bg-[var(--foreground)] px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-lg ${tooltipAlignClass}`}
                        >
                          <span className="font-bold">FY {point.year}</span>
                          <span className="mx-1.5 text-slate-400">&middot;</span>
                          <span className="font-mono">{point.filings.toLocaleString()}</span>{" "}
                          <span className="text-slate-300">({point.sharePct}%)</span>
                        </div>
                      )}

                      <button
                        type="button"
                        onPointerEnter={(e) => {
                          if (e.pointerType === "mouse") onHoverTrendYear(point.year);
                        }}
                        onFocus={(e) => {
                          if (e.currentTarget.matches(":focus-visible")) onHoverTrendYear(point.year);
                        }}
                        onBlur={() => {
                          if (hoveredTrendYear === point.year) onHoverTrendYear(null);
                        }}
                        onClick={() => onTogglePinTrendYear(point.year)}
                        aria-label={`FY ${point.year}: ${point.filings.toLocaleString()} filings (${point.sharePct}% of total)`}
                        aria-pressed={pinnedTrendYear === point.year}
                        className="group flex h-11 w-11 items-center justify-center rounded-full focus:outline-none"
                      >
                        <span
                          className={`block h-3 w-3 rounded-full border-[2.5px] border-[var(--brand-primary)] transition-transform duration-150 ${
                            isActive
                              ? "scale-125 bg-[var(--brand-primary)] ring-4 ring-[var(--ring-subtle)]"
                              : "bg-white group-hover:scale-125"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div
              className="mt-1 grid gap-2 text-center"
              style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
            >
              {coords.map((point) => (
                <span
                  key={point.year}
                  className={`text-xs font-bold transition-colors ${
                    activeTrendYear === point.year
                      ? "text-[var(--brand-primary)]"
                      : "text-[var(--foreground-muted)]"
                  }`}
                >
                  FY {point.year}
                </span>
              ))}
            </div>
          </div>
        )}

        <p className="text-[11px] font-medium text-[var(--foreground-muted)]">
          Note: Reflects certified DOL LCA disclosures in this database (FY 2026 includes filings through Q3).
        </p>
      </div>
    </motion.section>
  );
}
