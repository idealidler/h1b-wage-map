"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, MapPin, Search, X } from "lucide-react";
import type { StateLocationGroup } from "./types";

const QUICK_HUBS = [
  { label: "Santa Clara, CA", state: "CA", fips: "06085" },
  { label: "King, WA", state: "WA", fips: "53033" },
  { label: "New York, NY", state: "NY", fips: "36061" },
  { label: "Travis, TX", state: "TX", fips: "48453" },
  { label: "Cook, IL", state: "IL", fips: "17031" },
] as const;

interface CountyComboboxProps {
  locationList: StateLocationGroup[];
  selectedState: string;
  selectedCountyFips: string;
  disabled: boolean;
  onSelectState: (stateCode: string) => void;
  onSelectCounty: (fips: string, countyName: string, stateCode?: string) => void;
  onClearCounty: () => void;
}

export default function CountyCombobox({
  locationList,
  selectedState,
  selectedCountyFips,
  disabled,
  onSelectState,
  onSelectCounty,
  onClearCounty,
}: CountyComboboxProps) {
  const [countyQuery, setCountyQuery] = useState("");
  const [isCountyDropdownOpen, setIsCountyDropdownOpen] = useState(false);
  const [activeCountyIndex, setActiveCountyIndex] = useState(-1);

  const countyWrapperRef = useRef<HTMLDivElement>(null);
  const countyInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const instanceId = useId();
  const listboxId = `${instanceId}-county-listbox`;

  const stateCounties = useMemo(() => {
    if (!selectedState) return [];
    return locationList.find((loc) => loc.state === selectedState)?.counties ?? [];
  }, [locationList, selectedState]);

  const selectedCountyLabel = useMemo(() => {
    if (!selectedCountyFips) return "";
    const targetNum = Number.parseInt(selectedCountyFips, 10);
    return (
      stateCounties.find((c) => c.fips === targetNum || String(c.fips) === selectedCountyFips)
        ?.name ?? ""
    );
  }, [selectedCountyFips, stateCounties]);

  useEffect(() => {
    const syncTimer = window.setTimeout(() => {
      setCountyQuery(selectedCountyLabel);
    }, 0);
    return () => window.clearTimeout(syncTimer);
  }, [selectedCountyLabel]);

  useEffect(() => {
    const handleOutsideCounty = (event: PointerEvent) => {
      if (countyWrapperRef.current && !countyWrapperRef.current.contains(event.target as Node)) {
        setIsCountyDropdownOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutsideCounty);
    return () => document.removeEventListener("pointerdown", handleOutsideCounty);
  }, []);

  useEffect(() => {
    if (activeCountyIndex >= 0 && listRef.current) {
      const activeEl = listRef.current.querySelector<HTMLElement>(`[data-option-index="${activeCountyIndex}"]`);
      activeEl?.scrollIntoView({ block: "nearest" });
    }
  }, [activeCountyIndex]);

  const filteredCounties = useMemo(() => {
    const trimmed = countyQuery.trim().toLowerCase();
    if (!trimmed || (selectedCountyLabel && countyQuery === selectedCountyLabel)) {
      return stateCounties;
    }
    return stateCounties.filter((c) => c.name.toLowerCase().includes(trimmed));
  }, [countyQuery, selectedCountyLabel, stateCounties]);

  return (
    <div className="flex flex-col gap-3 rounded-t-[var(--radius-surface)] border-b border-[var(--border-subtle)] bg-white px-4 py-3.5 sm:px-5 z-20 relative">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Location Pickers */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--foreground)] shrink-0">
            <MapPin className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
            <span>Location</span>
          </div>

          <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:w-auto">
            <div className="relative w-full sm:w-36">
              <select
                aria-label="Select state"
                value={selectedState}
                disabled={disabled}
                onChange={(e) => {
                  const nextState = e.target.value;
                  setCountyQuery("");
                  setIsCountyDropdownOpen(false);
                  setActiveCountyIndex(-1);
                  onSelectState(nextState);
                }}
                className="select-clean h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--background-alt)] px-3 pr-8 text-sm font-medium text-[var(--foreground)] outline-none transition-colors hover:border-[var(--border-strong)] focus:border-[var(--brand-primary)] focus:bg-white focus:ring-4 focus:ring-[var(--ring-subtle)] disabled:opacity-50"
              >
                <option value="">All states</option>
                {locationList.map((loc) => (
                  <option key={loc.state} value={loc.state}>
                    {loc.state}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground-muted)]"
                aria-hidden="true"
              />
            </div>

            <div
              ref={countyWrapperRef}
              className={`relative w-full sm:w-56 ${isCountyDropdownOpen ? "z-30" : ""}`}
            >
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--foreground-muted)]"
                  aria-hidden="true"
                />
                <input
                  ref={countyInputRef}
                  type="text"
                  role="combobox"
                  aria-label="Search or select county"
                  aria-expanded={isCountyDropdownOpen}
                  aria-controls={listboxId}
                  aria-autocomplete="list"
                  aria-activedescendant={
                    isCountyDropdownOpen && activeCountyIndex >= 0
                      ? `${instanceId}-county-option-${activeCountyIndex}`
                      : undefined
                  }
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  disabled={!selectedState || disabled}
                  value={countyQuery}
                  placeholder={selectedState ? "Filter county..." : "Pick a state first"}
                  onFocus={() => {
                    if (selectedState && !disabled) {
                      setIsCountyDropdownOpen(true);
                      setActiveCountyIndex(-1);
                    }
                  }}
                  onChange={(e) => {
                    setCountyQuery(e.target.value);
                    setIsCountyDropdownOpen(true);
                    setActiveCountyIndex(-1);
                  }}
                  onKeyDown={(e) => {
                    if (!isCountyDropdownOpen && e.key === "ArrowDown" && selectedState) {
                      setIsCountyDropdownOpen(true);
                      return;
                    }
                    if (!isCountyDropdownOpen || filteredCounties.length === 0) {
                      if (e.key === "Escape") setIsCountyDropdownOpen(false);
                      return;
                    }
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setActiveCountyIndex((curr) => (curr < filteredCounties.length - 1 ? curr + 1 : 0));
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setActiveCountyIndex((curr) => (curr > 0 ? curr - 1 : filteredCounties.length - 1));
                    } else if (e.key === "Enter") {
                      e.preventDefault();
                      const target = filteredCounties[activeCountyIndex >= 0 ? activeCountyIndex : 0];
                      if (target) {
                        const nextFips = String(target.fips).padStart(5, "0");
                        setCountyQuery(target.name);
                        setIsCountyDropdownOpen(false);
                        onSelectCounty(nextFips, target.name, selectedState);
                        countyInputRef.current?.blur();
                      }
                    } else if (e.key === "Escape") {
                      setIsCountyDropdownOpen(false);
                    }
                  }}
                  className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--background-alt)] pl-8 pr-9 text-sm font-medium text-[var(--foreground)] outline-none transition-colors hover:border-[var(--border-strong)] focus:border-[var(--brand-primary)] focus:bg-white focus:ring-4 focus:ring-[var(--ring-subtle)] disabled:opacity-50 placeholder:text-[var(--foreground-muted)]"
                />
                {countyQuery && selectedState && (
                  <button
                    type="button"
                    aria-label="Clear selected county"
                    onClick={() => {
                      setCountyQuery("");
                      setActiveCountyIndex(-1);
                      setIsCountyDropdownOpen(true);
                      onClearCounty();
                      countyInputRef.current?.focus();
                    }}
                    className="absolute right-0.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-md text-[var(--foreground-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {isCountyDropdownOpen && selectedState && (
                <ul
                  ref={listRef}
                  id={listboxId}
                  role="listbox"
                  aria-label={`Counties in ${selectedState}`}
                  className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-[min(280px,36dvh)] overflow-y-auto overscroll-contain rounded-xl border border-[var(--border-subtle)] bg-white p-1 shadow-[var(--shadow-floating)]"
                >
                  {filteredCounties.length > 0 ? (
                    filteredCounties.map((county, idx) => {
                      const paddedFips = String(county.fips).padStart(5, "0");
                      const isSelected =
                        selectedCountyFips === paddedFips ||
                        selectedCountyFips === String(county.fips);
                      const isHighlighted = idx === activeCountyIndex;
                      return (
                        <li key={county.fips} role="none">
                          <button
                            id={`${instanceId}-county-option-${idx}`}
                            data-option-index={idx}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setCountyQuery(county.name);
                              setIsCountyDropdownOpen(false);
                              onSelectCounty(paddedFips, county.name, selectedState);
                              countyInputRef.current?.blur();
                            }}
                            className={`flex w-full min-h-[38px] items-center justify-between rounded-lg px-3 py-1.5 text-left text-sm font-medium transition-colors ${
                              isHighlighted || isSelected
                                ? "bg-[var(--brand-primary-muted)] font-semibold text-[var(--brand-primary)]"
                                : "text-[var(--foreground)] hover:bg-[var(--background-alt)]"
                            }`}
                          >
                            <span className="truncate">{county.name}</span>
                          </button>
                        </li>
                      );
                    })
                  ) : (
                    <li role="presentation" className="px-3 py-4 text-center text-xs font-medium text-[var(--foreground-muted)]">
                      No matching counties in {selectedState}
                    </li>
                  )}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Quick Hub Shortcuts */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-[var(--foreground-muted)] mr-0.5 hidden xl:inline">
            Jump to:
          </span>
          {QUICK_HUBS.map((hub) => {
            const isActive = selectedCountyFips === hub.fips;
            return (
              <button
                key={hub.fips}
                type="button"
                disabled={disabled}
                onClick={() => onSelectCounty(hub.fips, hub.label, hub.state)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-50 ${
                  isActive
                    ? "border-[var(--brand-primary)] bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--background-alt)] text-[var(--foreground-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--foreground)]"
                }`}
              >
                {hub.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
