"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, MapPin, Search, X } from "lucide-react";
import type { StateLocationGroup } from "./types";

interface CountyComboboxProps {
  locationList: StateLocationGroup[];
  selectedState: string;
  selectedCountyFips: string;
  disabled: boolean;
  onSelectState: (stateCode: string) => void;
  onSelectCounty: (fips: string, countyName: string) => void;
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
  const listboxId = useId();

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

  const filteredCounties = useMemo(() => {
    const trimmed = countyQuery.trim().toLowerCase();
    if (!trimmed || (selectedCountyLabel && countyQuery === selectedCountyLabel)) {
      return stateCounties;
    }
    return stateCounties.filter((c) => c.name.toLowerCase().includes(trimmed));
  }, [countyQuery, selectedCountyLabel, stateCounties]);

  return (
    <div className="order-2 sm:order-1 bg-[var(--surface-raised)] rounded-[var(--radius-surface)] border border-[var(--border-subtle)] p-4 sm:p-5 flex flex-col md:flex-row md:items-end justify-between gap-4 z-10 relative shadow-[var(--shadow-surface)]">
      <div className="flex items-center gap-3 w-full md:w-auto">
        <div className="bg-[var(--surface-muted)] p-2.5 rounded-xl hidden sm:block border border-[var(--border-subtle)]">
          <MapPin className="w-5 h-5 text-[var(--foreground-muted)]" aria-hidden="true" />
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">
            02 / Explore wage levels
          </p>
          <h2 className="mt-1 text-lg font-bold tracking-tight text-[var(--foreground)] leading-tight">
            Explore regions
          </h2>
          <p className="text-xs text-[var(--foreground-muted)] font-medium">
            Compare active 2026–27 cutoffs with estimated Feb 2027 projections
          </p>
        </div>
      </div>

      <div className="flex w-full flex-col items-center gap-3 sm:flex-row md:w-auto">
        <div className="relative group w-full sm:flex-1 md:w-48 md:flex-none">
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
            className="select-clean h-12 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--background-alt)] px-3 py-2.5 pr-9 text-base sm:text-sm font-medium text-[var(--foreground)] outline-none transition-all focus:border-[var(--brand-primary)] focus:bg-white focus:ring-4 focus:ring-[var(--ring-subtle)] disabled:opacity-50"
          >
            <option value="">Select State</option>
            {locationList.map((loc) => (
              <option key={loc.state} value={loc.state}>
                {loc.state}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground-muted)]"
            aria-hidden="true"
          />
        </div>

        <div
          ref={countyWrapperRef}
          className={`relative w-full sm:flex-1 md:w-56 md:flex-none ${isCountyDropdownOpen ? "z-30" : ""}`}
        >
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground-muted)]"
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
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              disabled={!selectedState || disabled}
              value={countyQuery}
              placeholder={selectedState ? "Search or pick county" : "Select State first"}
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
                    onSelectCounty(nextFips, target.name);
                    countyInputRef.current?.blur();
                  }
                } else if (e.key === "Escape") {
                  setIsCountyDropdownOpen(false);
                }
              }}
              className="h-12 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--background-alt)] pl-9 pr-11 text-base sm:text-sm font-medium text-[var(--foreground)] outline-none transition-all focus:border-[var(--brand-primary)] focus:bg-white focus:ring-4 focus:ring-[var(--ring-subtle)] disabled:opacity-50 placeholder:text-[var(--foreground-muted)]"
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
                className="absolute right-1 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg text-[var(--foreground-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {isCountyDropdownOpen && selectedState && (
            <ul
              id={listboxId}
              role="listbox"
              aria-label={`Counties in ${selectedState}`}
              className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-[min(280px,36dvh)] overflow-y-auto overscroll-contain rounded-xl border border-[var(--border-subtle)] bg-white p-1 shadow-xl"
            >
              {filteredCounties.length > 0 ? (
                filteredCounties.map((county, idx) => {
                  const paddedFips = String(county.fips).padStart(5, "0");
                  const isSelected =
                    selectedCountyFips === paddedFips ||
                    selectedCountyFips === String(county.fips);
                  const isHighlighted = idx === activeCountyIndex;
                  return (
                    <li key={county.fips} role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        onClick={() => {
                          setCountyQuery(county.name);
                          setIsCountyDropdownOpen(false);
                          onSelectCounty(paddedFips, county.name);
                          countyInputRef.current?.blur();
                        }}
                        className={`flex w-full min-h-[44px] items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                          isHighlighted || isSelected
                            ? "bg-[var(--brand-primary-muted)] font-bold text-[var(--brand-primary)]"
                            : "text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
                        }`}
                      >
                        <span className="truncate">{county.name}</span>
                      </button>
                    </li>
                  );
                })
              ) : (
                <li className="px-3 py-4 text-center text-xs font-medium text-[var(--foreground-muted)]">
                  No matching counties in {selectedState}
                </li>
              )}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
