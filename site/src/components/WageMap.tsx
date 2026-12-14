"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import Map, { Source, Layer, Popup, NavigationControl, GeolocateControl, MapRef } from "react-map-gl";
import type { ExpressionSpecification } from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import bbox from "@turf/bbox"; 
import { ChevronDown, MapPin, Loader2, AlertCircle, ExternalLink, CheckCircle2, Calculator, Search, X } from "lucide-react";
import { useDebounce } from "@/lib/hooks/useDebounce";
import {
  findCountyWagesByFips,
  getBaseSocCode,
  getNextWageTierDelta,
  getWageLevel,
  hasValidWageThresholds,
  summarizeWageDistribution,
  WAGE_LEVEL_ODDS,
} from "@/lib/soc";

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
const LOCAL_GEOJSON_URL = "/county-geometry-v2.geojson";
const FALLBACK_GEOJSON_URL = "https://raw.githubusercontent.com/plotly/datasets/master/geojson-counties-fips.json";
const MAP_REQUEST_TIMEOUT_MS = 15_000;
const FR_RULE_URL =
  "https://www.federalregister.gov/documents/2025/12/29/2025-23853/weighted-selection-process-for-registrants-and-petitioners-seeking-to-file-cap-subject-h-1b";

// Synchronized with our global.css tokens for Mapbox Canvas injection
const COLORS = {
  L4: "#10b981",
  L3: "#2563eb",
  L2: "#f59e0b",
  L1: "#ef4444",
  NONE: "#f5f7fa",
};

const MAP_COLOR_KEY = [
  { level: 4 as const, short: "L4", label: "Level IV", entries: "4x", odds: "~61%", color: COLORS.L4, textColor: "#047857", cardTone: "border-emerald-300 bg-emerald-50/70 text-emerald-900" },
  { level: 3 as const, short: "L3", label: "Level III", entries: "3x", odds: "~46%", color: COLORS.L3, textColor: "#1d4ed8", cardTone: "border-blue-300 bg-blue-50/70 text-blue-900" },
  { level: 2 as const, short: "L2", label: "Level II", entries: "2x", odds: "~30%", color: COLORS.L2, textColor: "#b45309", cardTone: "border-amber-300 bg-amber-50/70 text-amber-950" },
  { level: 1 as const, short: "L1", label: "Level I", entries: "1x", odds: "~15%", color: COLORS.L1, textColor: "#b91c1c", cardTone: "border-red-300 bg-red-50/70 text-red-900" },
] as const;

let cachedGeoJson: GeoJSON.FeatureCollection | null = null;
let geoJsonRequest: Promise<GeoJSON.FeatureCollection> | null = null;
const wageDataCache = new globalThis.Map<string, Record<string, WageData>>();
const wageDataRequests = new globalThis.Map<string, Promise<Record<string, WageData>>>();

async function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), MAP_REQUEST_TIMEOUT_MS);

  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timeout);
  }
}

async function fetchJsonWithRetry<T>(url: string, errorMessage: string): Promise<T> {
  const readJson = async (requestUrl: string, cache?: RequestCache) => {
    const response = await fetchWithTimeout(requestUrl, cache ? { cache } : undefined);
    if (!response.ok) throw new Error(errorMessage);
    return (await response.json()) as T;
  };

  try {
    return await readJson(url);
  } catch {
    const separator = url.includes("?") ? "&" : "?";
    return readJson(`${url}${separator}retry=${Date.now()}`, "reload");
  }
}

function isValidGeoJson(data: GeoJSON.FeatureCollection): boolean {
  return (
    data.type === "FeatureCollection" &&
    Array.isArray(data.features) &&
    data.features.length > 3000 &&
    data.features.some((feature) => feature.id != null)
  );
}

async function loadGeoJson(): Promise<GeoJSON.FeatureCollection> {
  if (cachedGeoJson) return cachedGeoJson;
  if (!geoJsonRequest) {
    geoJsonRequest = Promise.resolve().then(async () => {
      try {
        const data = await fetchJsonWithRetry<GeoJSON.FeatureCollection>(
          LOCAL_GEOJSON_URL,
          "Failed to load map geometry"
        );
        if (!isValidGeoJson(data)) throw new Error("Failed to load map geometry");
        cachedGeoJson = data;
        return data;
      } catch (localError) {
        console.warn("Local map geometry failed to load; falling back to remote geometry.", localError);
      }

      const data = await fetchJsonWithRetry<GeoJSON.FeatureCollection>(
        FALLBACK_GEOJSON_URL,
        "Failed to load map geometry"
      );
      if (!isValidGeoJson(data)) throw new Error("Failed to load map geometry");
      cachedGeoJson = data;
      return data;
    }).catch((error) => {
      geoJsonRequest = null;
      throw error;
    });
  }
  return geoJsonRequest;
}

async function loadWageData(baseSocCode: string): Promise<Record<string, WageData>> {
  const cached = wageDataCache.get(baseSocCode);
  if (cached) return cached;
  const pending = wageDataRequests.get(baseSocCode);
  if (pending) return pending;

  const request = fetchJsonWithRetry<Record<string, WageData>>(
    `/jobs-2026-27/${baseSocCode}.json`,
    "No wage data found"
  )
    .then((data) => {
      if (Object.keys(data).length === 0) throw new Error("No wage data found");
      wageDataCache.set(baseSocCode, data);
      return data;
    })
    .finally(() => wageDataRequests.delete(baseSocCode));

  wageDataRequests.set(baseSocCode, request);
  return request;
}

interface WageData { s: string; c: string; l1: number; l2: number; l3: number; l4: number; }
interface WageFeatureProperties extends WageData {
  fips?: string;
  userLevel?: number;
}

interface ActivePopupData {
  longitude: number;
  latitude: number;
  properties: WageFeatureProperties;
}

export default function WageMap({ socCode, jobTitle, userSalary }: { socCode: string; jobTitle?: string; userSalary: number; }) {
  const mapRef = useRef<MapRef>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const countyWrapperRef = useRef<HTMLDivElement>(null);
  const countyInputRef = useRef<HTMLInputElement>(null);
  const [geoJson, setGeoJson] = useState<GeoJSON.FeatureCollection | null>(null);
  const [wageMapData, setWageMapData] = useState<Record<string, WageData>>({});
  const [hoverInfo, setHoverInfo] = useState<ActivePopupData | null>(null);
  const [selectedInfo, setSelectedInfo] = useState<ActivePopupData | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "ready">("idle");
  const [selectedState, setSelectedState] = useState<string>("");
  const [selectedCountyFips, setSelectedCountyFips] = useState<string>("");
  const [countyQuery, setCountyQuery] = useState<string>("");
  const [isCountyDropdownOpen, setIsCountyDropdownOpen] = useState(false);
  const [activeCountyIndex, setActiveCountyIndex] = useState(-1);
  const [mapGestureMode, setMapGestureMode] = useState<"desktop" | "touch" | null>(null);
  const [isCompactMobile, setIsCompactMobile] = useState(false);
  const [loadError, setLoadError] = useState<"geometry" | "wage" | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const debouncedSalary = useDebounce(userSalary, 150);

  useEffect(() => {
    const touchQuery = window.matchMedia("(max-width: 639px), (pointer: coarse)");
    const compactQuery = window.matchMedia("(max-width: 639px)");
    const syncViewportFlags = () => {
      setMapGestureMode(touchQuery.matches ? "touch" : "desktop");
      setIsCompactMobile(compactQuery.matches);
    };
    const timer = window.setTimeout(syncViewportFlags, 0);
    touchQuery.addEventListener("change", syncViewportFlags);
    compactQuery.addEventListener("change", syncViewportFlags);

    const handleOutsideCounty = (event: PointerEvent) => {
      if (countyWrapperRef.current && !countyWrapperRef.current.contains(event.target as Node)) {
        setIsCountyDropdownOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutsideCounty);

    return () => {
      window.clearTimeout(timer);
      touchQuery.removeEventListener("change", syncViewportFlags);
      compactQuery.removeEventListener("change", syncViewportFlags);
      document.removeEventListener("pointerdown", handleOutsideCounty);
    };
  }, []);

  useEffect(() => {
    if (!socCode) return;
    let isMounted = true;
    const baseSocCode = getBaseSocCode(socCode);
    const cachedWageData = wageDataCache.get(baseSocCode);
    const statusTimer = setTimeout(() => {
      setLoadError(null);
      setMapError(null);
      setStatus(cachedWageData && cachedGeoJson ? "ready" : "loading");
    }, 0);

    const fetchData = async () => {
      try {
        const [mapGeometry, wageData] = await Promise.all([
          loadGeoJson(),
          loadWageData(baseSocCode),
        ]);

        if (isMounted) {
          setGeoJson(mapGeometry);
          setWageMapData(wageData);
          setStatus("ready");
        }
      } catch (error) {
        if (isMounted) {
          setLoadError(error instanceof Error && error.message.includes("geometry") ? "geometry" : "wage");
          setStatus("error");
        }
      }
    };

    fetchData();
    return () => {
      clearTimeout(statusTimer);
      isMounted = false;
    };
  }, [retryNonce, socCode]);

  const geoData = useMemo<GeoJSON.FeatureCollection | null>(() => {
    if (!geoJson || Object.keys(wageMapData).length === 0) return null;

    const processedFeatures = geoJson.features.map((feature) => {
      const featureId = feature.id != null ? String(feature.id) : "";
      const countyWages = findCountyWagesByFips(wageMapData, featureId);

      const newProps = { ...(feature.properties || {}), fips: featureId } as Partial<WageFeatureProperties>;
      if (countyWages) {
        Object.assign(newProps, countyWages);
      }

      return { ...feature, properties: newProps };
    });

    return { type: "FeatureCollection", features: processedFeatures };
  }, [geoJson, wageMapData]);

  const effectiveSalary = Number.isFinite(userSalary) && userSalary > 0 ? userSalary : 0;

  const fillColorExpression = useMemo<ExpressionSpecification>(
    () => [
      "case",
      ["!", ["has", "l1"]],
      COLORS.NONE,
      ["<=", ["get", "l1"], 0],
      COLORS.NONE,
      ["<=", debouncedSalary, 0],
      COLORS.NONE,
      [">=", debouncedSalary, ["get", "l4"]],
      COLORS.L4,
      [">=", debouncedSalary, ["get", "l3"]],
      COLORS.L3,
      [">=", debouncedSalary, ["get", "l2"]],
      COLORS.L2,
      [">=", debouncedSalary, ["get", "l1"]],
      COLORS.L1,
      COLORS.NONE,
    ],
    [debouncedSalary]
  );

  const locationList = useMemo(() => {
    if (Object.keys(wageMapData).length === 0) return [];
    const stateMap: Record<string, { name: string; fips: number }[]> = {};
    Object.entries(wageMapData).forEach(([fips, data]) => {
        if (!data.s || !data.c || !hasValidWageThresholds(data)) return;
        if (!stateMap[data.s]) stateMap[data.s] = [];
        stateMap[data.s].push({ name: data.c, fips: Number(fips) });
    });
    return Object.keys(stateMap).sort().map(state => ({
        state, counties: stateMap[state].sort((a, b) => a.name.localeCompare(b.name))
    }));
  }, [wageMapData]);

  const stateCounties = useMemo(() => {
    if (!selectedState) return [];
    return locationList.find((loc) => loc.state === selectedState)?.counties ?? [];
  }, [locationList, selectedState]);

  const selectedCountyLabel = useMemo(() => {
    if (!selectedCountyFips) return "";
    return stateCounties.find((c) => String(c.fips) === selectedCountyFips)?.name ?? "";
  }, [selectedCountyFips, stateCounties]);

  const filteredCounties = useMemo(() => {
    const trimmed = countyQuery.trim().toLowerCase();
    if (!trimmed || (selectedCountyLabel && countyQuery === selectedCountyLabel)) {
      return stateCounties;
    }
    return stateCounties.filter((c) => c.name.toLowerCase().includes(trimmed));
  }, [countyQuery, selectedCountyLabel, stateCounties]);

  const handleJumpToState = (stateCode: string) => {
      if (!geoData || !mapRef.current) return;
      const stateFeatures = geoData.features.filter((f) => (f.properties as Partial<WageFeatureProperties>).s === stateCode);
      if (stateFeatures.length > 0) {
          const [minLng, minLat, maxLng, maxLat] = bbox({ type: "FeatureCollection", features: stateFeatures });
          mapRef.current.fitBounds([[minLng, minLat], [maxLng, maxLat]], { padding: 40, duration: 1500 });
          setSelectedInfo(null);
      }
  };

  const handleJumpToCounty = (fips: string) => {
      if (!geoData) return;
      const targetFips = Number.parseInt(fips, 10);
      const feature = geoData.features.find((f) => {
        const featureId = f.id != null ? String(f.id) : "";
        const numericId = Number.parseInt(featureId, 10);
        return numericId === targetFips || featureId === fips;
      });
      if (feature) {
          const [minLng, minLat, maxLng, maxLat] = bbox(feature);
          const isMobile = window.matchMedia("(max-width: 639px)").matches;
          if (mapRef.current && !mapError) {
            mapRef.current.fitBounds([[minLng, minLat], [maxLng, maxLat]], {
              padding: isMobile
                ? { top: 24, bottom: 165, left: 24, right: 24 }
                : { top: 320, bottom: 50, left: 50, right: 50 },
              maxZoom: 9.5,
              duration: 1500,
            });
          }
          setSelectedInfo({ longitude: (minLng + maxLng) / 2, latitude: (minLat + maxLat) / 2, properties: feature.properties as WageFeatureProperties });
          setHoverInfo(null);
          if (isMobile) {
            requestAnimationFrame(() => {
              mapContainerRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
            });
          }
      }
  };

  const liveSelectedCountyProps = useMemo(() => {
    if (selectedCountyFips && Object.keys(wageMapData).length > 0) {
      const fresh = findCountyWagesByFips(wageMapData, selectedCountyFips);
      if (fresh) return fresh;
      if (selectedInfo?.properties) {
        return { ...selectedInfo.properties, l1: 0, l2: 0, l3: 0, l4: 0 };
      }
      return null;
    }
    return selectedInfo?.properties ?? null;
  }, [selectedCountyFips, selectedInfo, wageMapData]);

  const activePopup = selectedInfo || hoverInfo;
  const activePopupProps =
    activePopup && selectedInfo && liveSelectedCountyProps ? liveSelectedCountyProps : activePopup?.properties ?? null;
  const activePopupHasValidWages = activePopupProps ? hasValidWageThresholds(activePopupProps) : false;
  const activePopupLevel = activePopupProps ? getWageLevel(effectiveSalary, activePopupProps) : 0;
  const selectedCountyProps = liveSelectedCountyProps;
  const selectedHasValidWages = selectedCountyProps ? hasValidWageThresholds(selectedCountyProps) : false;
  const selectedCountyLevel = selectedCountyProps ? getWageLevel(effectiveSalary, selectedCountyProps) : 0;
  const selectedCountyNextDelta = selectedCountyProps
    ? getNextWageTierDelta(effectiveSalary, selectedCountyProps)
    : null;
  const wageDistribution = useMemo(
    () => summarizeWageDistribution(effectiveSalary, Object.values(wageMapData)),
    [effectiveSalary, wageMapData]
  );
  const mapStatusMessage = status === "loading"
    ? "Updating wage data."
    : status === "error"
      ? "Wage data is unavailable for this occupation."
      : status === "ready"
        ? `Wage data loaded for ${jobTitle || "the selected occupation"}.`
        : "Select an occupation to load wage data.";

  return (
    <div className="flex flex-col gap-2 h-full">

      {/* Top Control Bar */}
      <div className="order-2 sm:order-1 bg-[var(--surface-raised)] rounded-[var(--radius-surface)] border border-[var(--border-subtle)] p-4 sm:p-5 flex flex-col md:flex-row md:items-end justify-between gap-4 z-10 relative shadow-[var(--shadow-surface)]">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="bg-[var(--surface-muted)] p-2.5 rounded-xl hidden sm:block border border-[var(--border-subtle)]">
                  <MapPin className="w-5 h-5 text-[var(--foreground-muted)]" />
               </div>
               <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">02 / Explore wage levels</p>
              <h2 className="mt-1 text-lg font-bold tracking-tight text-[var(--foreground)] leading-tight">Explore regions</h2>
              <p className="text-xs text-[var(--foreground-muted)] font-medium">Zoom to a state or county to compare thresholds</p>
               </div>
          </div>

            <div className="flex w-full flex-col items-center gap-3 sm:flex-row md:w-auto">
              <div className="relative group w-full sm:flex-1 md:w-48 md:flex-none">
                  <select
                    aria-label="Select state"
                    value={selectedState}
                    disabled={status !== "ready"}
                    onChange={(e) => {
                      const nextState = e.target.value;
                      setSelectedState(nextState);
                      setSelectedCountyFips("");
                      setCountyQuery("");
                      setIsCountyDropdownOpen(false);
                      setActiveCountyIndex(-1);
                      if (nextState) handleJumpToState(nextState);
                    }}
                    className="select-clean h-12 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--background-alt)] px-3 py-2.5 pr-9 text-base sm:text-sm font-medium text-[var(--foreground)] outline-none transition-all focus:border-[var(--brand-primary)] focus:bg-white focus:ring-4 focus:ring-[var(--ring-subtle)] disabled:opacity-50"
                  >
                      <option value="">Select State</option>
                      {locationList.map((loc) => (<option key={loc.state} value={loc.state}>{loc.state}</option>))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground-muted)]" aria-hidden="true" />
              </div>
              <div ref={countyWrapperRef} className={`relative w-full sm:flex-1 md:w-56 md:flex-none ${isCountyDropdownOpen ? "z-30" : ""}`}>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground-muted)]" aria-hidden="true" />
                    <input
                      ref={countyInputRef}
                      type="text"
                      role="combobox"
                      aria-label="Search or select county"
                      aria-expanded={isCountyDropdownOpen}
                      aria-controls="county-search-listbox"
                      aria-autocomplete="list"
                      enterKeyHint="search"
                      autoComplete="off"
                      autoCorrect="off"
                      spellCheck={false}
                      disabled={!selectedState || status !== "ready"}
                      value={countyQuery}
                      placeholder={selectedState ? "Search or pick county" : "Select State first"}
                      onFocus={() => {
                        if (selectedState && status === "ready") {
                          setIsCountyDropdownOpen(true);
                          setActiveCountyIndex(-1);
                        }
                      }}
                      onChange={(e) => {
                        setCountyQuery(e.target.value);
                        setSelectedCountyFips("");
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
                            const nextFips = String(target.fips);
                            setSelectedCountyFips(nextFips);
                            setCountyQuery(target.name);
                            setIsCountyDropdownOpen(false);
                            handleJumpToCounty(nextFips);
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
                          setSelectedCountyFips("");
                          setSelectedInfo(null);
                          setActiveCountyIndex(-1);
                          setIsCountyDropdownOpen(true);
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
                      id="county-search-listbox"
                      role="listbox"
                      aria-label={`Counties in ${selectedState}`}
                      className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-[min(280px,36dvh)] overflow-y-auto overscroll-contain rounded-xl border border-[var(--border-subtle)] bg-white p-1 shadow-xl"
                    >
                      {filteredCounties.length > 0 ? (
                        filteredCounties.map((county, idx) => {
                          const isSelected = String(county.fips) === selectedCountyFips;
                          const isHighlighted = idx === activeCountyIndex;
                          return (
                            <li key={county.fips} role="option" aria-selected={isSelected}>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextFips = String(county.fips);
                                  setSelectedCountyFips(nextFips);
                                  setCountyQuery(county.name);
                                  setIsCountyDropdownOpen(false);
                                  handleJumpToCounty(nextFips);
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

      {/* Always-visible Map Color Key */}
      <div
        role="region"
        aria-label="Map color key"
        className="order-3 sm:order-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-white px-3 py-2 text-[11px] font-semibold text-[var(--foreground)] shadow-[var(--shadow-surface)]"
      >
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--foreground-muted)]">
          Map colors
        </span>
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
            className="h-2.5 w-2.5 shrink-0 rounded-sm border border-slate-300 bg-[#e2e8f0]"
            aria-hidden="true"
          />
          <span>Below L1 / N/A</span>
        </span>
      </div>

      {/* Map Container */}
      <div
        ref={mapContainerRef}
        aria-busy={status === "loading"}
        aria-label="Interactive county wage map"
        role="region"
        className="order-4 sm:order-3 h-[420px] sm:h-[500px] md:h-[650px] w-full rounded-[var(--radius-surface)] overflow-hidden relative bg-[var(--background-alt)] border border-[var(--border-subtle)] shadow-[var(--shadow-surface)]"
      >
        <p className="sr-only" aria-live="polite">{mapStatusMessage}</p>
        {!TOKEN && (<div className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 backdrop-blur-sm z-50"><AlertCircle className="w-10 h-10 text-[var(--brand-warning)] mb-3" /><p className="text-[var(--foreground)] font-bold text-lg">Missing Mapbox Token</p></div>)}
        {status === "loading" && (<div className="absolute inset-0 flex flex-col items-center justify-center bg-white/55 z-40 backdrop-blur-[2px]"><Loader2 className="w-8 h-8 text-[var(--brand-primary)] animate-spin mb-3" /><span className="text-sm font-bold text-[var(--foreground)] tracking-wide">Updating wage data...</span><span className="mt-1 text-xs font-medium text-[var(--foreground-muted)]">Your map stays visible while the new role loads.</span></div>)}
        {status === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 z-40 px-4 text-center backdrop-blur-md">
            <AlertCircle className="w-12 h-12 text-[var(--brand-accent)] mb-3" />
            <p className="text-[var(--foreground)] font-bold text-lg">
              {loadError === "geometry" ? "Map boundary data could not load" : "No wage data found"}
            </p>
            <p className="text-sm text-[var(--foreground-muted)] mt-1.5 max-w-sm">
              {loadError === "geometry"
                ? "Check your connection and try loading the map again."
                : "Try selecting a broader role title or choose a nearby SOC option from the list."}
            </p>
            <button type="button" onClick={() => setRetryNonce((current) => current + 1)} className="btn-secondary mt-4 !min-h-10 !px-4 !py-2 text-sm">
              Try again
            </button>
          </div>
        )}


        {mapError && status !== "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/95 z-40 px-4 text-center backdrop-blur-md">
            <AlertCircle className="w-10 h-10 text-[var(--brand-accent)] mb-3" aria-hidden="true" />
            <p className="text-[var(--foreground)] font-bold text-lg">Interactive map unavailable</p>
            <p className="text-sm text-[var(--foreground-muted)] mt-1.5 max-w-md">{mapError}</p>
            {activePopup && (
              <div className="mt-4 w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-white p-4 text-left shadow-sm">
                <p className="font-bold text-[var(--foreground)]">{activePopup.properties.c}, {activePopup.properties.s}</p>
                <div className="mt-2 space-y-1.5">
                  <LevelRow level={4} amount={activePopup.properties.l4} activeLevel={activePopupLevel} tone="success" />
                  <LevelRow level={3} amount={activePopup.properties.l3} activeLevel={activePopupLevel} tone="primary" />
                  <LevelRow level={2} amount={activePopup.properties.l2} activeLevel={activePopupLevel} tone="accent" />
                  <LevelRow level={1} amount={activePopup.properties.l1} activeLevel={activePopupLevel} tone="warning" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Re-designed Probability Legend */}
        {status === "ready" && (
          <div role="group" aria-label="Estimated registration odds legend" className="absolute bottom-6 left-4 right-auto z-10 hidden w-64 max-w-64 rounded-[var(--radius-surface)] border border-[var(--border-subtle)] bg-[var(--surface-floating)] p-4 shadow-[var(--shadow-floating)] backdrop-blur-xl sm:block">
              <h4 className="mb-1 text-xs font-bold text-[var(--foreground)] sm:text-[13px]">Estimated Registration Odds</h4>
              <p className="mb-2 text-[10px] leading-relaxed text-[var(--foreground-muted)] sm:mb-3 sm:text-[11px]">
                Estimates based on the H-1B registration rule&apos;s weighted entries, not a guarantee of selection.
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
        )}

        {mapGestureMode !== null && (
        <Map
            key={mapGestureMode}
            ref={mapRef}
            cooperativeGestures={mapGestureMode === "touch"}
            initialViewState={{ longitude: -96, latitude: 37.8, zoom: 3.5 }}
            style={{ width: "100%", height: "100%" }}
            mapStyle="mapbox://styles/mapbox/light-v11"
            mapboxAccessToken={TOKEN}
            interactiveLayerIds={['county-fill']}
            onError={() => {
              setMapError("Map tiles or WebGL rendering could not initialize. Use the state and county selectors above to check exact thresholds.");
            }}
            onMove={(evt) => { if (evt.originalEvent && hoverInfo) setHoverInfo(null); }}
            onMouseMove={(event) => {
                if (selectedInfo || isCompactMobile) return; 
                const { features, lngLat } = event;
                const f = features && features[0];
                if (f && f.properties?.l1) setHoverInfo({ longitude: lngLat.lng, latitude: lngLat.lat, properties: f.properties as WageFeatureProperties });
                else setHoverInfo(null);
            }}
            onMouseLeave={() => !selectedInfo && setHoverInfo(null)}
            onClick={(event) => {
                const { features, lngLat } = event;
                const f = features && features[0];
                if (f && f.properties?.l1) {
                    const props = f.properties as WageFeatureProperties;
                    setSelectedInfo({ longitude: lngLat.lng, latitude: lngLat.lat, properties: props });
                    if (props.s) setSelectedState(props.s);
                    if (props.c) setCountyQuery(props.c);
                    setSelectedCountyFips(props.fips || (f.id != null ? String(f.id) : ""));
                    setHoverInfo(null); 
                } else {
                    setSelectedInfo(null);
                    setSelectedCountyFips("");
                    setCountyQuery("");
                }
            }}
        >
            <GeolocateControl position="top-right" />
            <NavigationControl position="top-right" showCompass={false} />

            <Source id="county-wage-source" type="geojson" data={geoData || { type: "FeatureCollection", features: [] }}>
                <Layer id="county-fill" type="fill" paint={{ "fill-color": fillColorExpression, "fill-opacity": ["case", ["boolean", ["feature-state", "hover"], false], 1, 0.85] }} /> 
                <Layer id="county-outline" type="line" paint={{ "line-color": "#ffffff", "line-width": 0.5, "line-opacity": 0.3 }} />
                <Layer id="county-label" type="symbol" minzoom={5.5} layout={{ "text-field": ["get", "c"], "text-font": ["Open Sans Semibold", "Arial Unicode MS Bold"], "text-size": 11, "text-anchor": "center", "text-max-width": 6 }} paint={{ "text-color": "#0f172a", "text-halo-color": "#ffffff", "text-halo-width": 2 }} />
            </Source>

            {/* Premium Data Popup (desktop/tablet; mobile uses inline result card above map) */}
            {activePopup && activePopupProps && !isCompactMobile && (
                <Popup 
                  longitude={activePopup.longitude} 
                  latitude={activePopup.latitude} 
                  offset={15} 
                  closeButton={false} 
                  closeOnClick={false} 
                  className="z-50 !rounded-2xl overflow-hidden" 
                  maxWidth="calc(100vw - 24px)"
                >
                    <div className="p-2 font-sans bg-white">
                        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
                          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">Selected geography</p>
                            <h3 className="font-bold text-[var(--foreground)] text-[17px] leading-tight">{activePopupProps.c}</h3>
                            <div className="flex items-center justify-between mt-1">
                                <span className="text-[13px] font-medium text-[var(--foreground-muted)]">{activePopupProps.s}</span>
                                <span className="text-[11px] bg-[var(--surface-muted)] px-2.5 py-1 rounded-md text-[var(--foreground)] font-mono font-bold border border-[var(--border-subtle)]">
                                  Your Salary: ${effectiveSalary.toLocaleString()}
                                </span>
                            </div>
                        </div>

                        {activePopupHasValidWages ? (
                          <div className="space-y-1.5">
                              <LevelRow level={4} amount={activePopupProps.l4} activeLevel={activePopupLevel} tone="success" />
                              <LevelRow level={3} amount={activePopupProps.l3} activeLevel={activePopupLevel} tone="primary" />
                              <LevelRow level={2} amount={activePopupProps.l2} activeLevel={activePopupLevel} tone="accent" />
                              <LevelRow level={1} amount={activePopupProps.l1} activeLevel={activePopupLevel} tone="warning" />
                          </div>
                        ) : (
                          <p className="rounded-xl bg-[var(--background-alt)] px-3 py-2 text-xs font-medium text-[var(--foreground-muted)]">
                            OEWS wage data is not published for this occupation in this county.
                          </p>
                        )}
                        <p className="sr-only">
                          {activePopupProps.c}, {activePopupProps.s}. Level 1 ${activePopupProps.l1.toLocaleString()}, Level 2 ${activePopupProps.l2.toLocaleString()}, Level 3 ${activePopupProps.l3.toLocaleString()}, Level 4 ${activePopupProps.l4.toLocaleString()}.
                        </p>

                    </div>
                </Popup>
            )}
        </Map>
        )}

        {/* Mobile Floating Selected County Result Dock */}
        {status === "ready" && selectedCountyProps && !mapError && (
          <div
            role="region"
            aria-label="Selected county quick result"
            className="sm:hidden absolute inset-x-2.5 bottom-2.5 z-20 rounded-2xl border border-[var(--border-strong)] bg-white/95 p-3 shadow-[var(--shadow-floating)] backdrop-blur-md"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[var(--foreground)]">
                  {selectedCountyProps.c}, {selectedCountyProps.s}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                  {!selectedHasValidWages ? (
                    <span className="inline-flex items-center rounded-md border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-slate-700">
                      No OEWS data
                    </span>
                  ) : selectedCountyLevel >= 1 ? (
                    <span
                      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-white"
                      style={{
                        backgroundColor:
                          MAP_COLOR_KEY.find((item) => item.level === selectedCountyLevel)?.color ?? COLORS.L1,
                      }}
                    >
                      {WAGE_LEVEL_ODDS[selectedCountyLevel as 1 | 2 | 3 | 4].label} (
                      {WAGE_LEVEL_ODDS[selectedCountyLevel as 1 | 2 | 3 | 4].entries}x)
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-md border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-slate-700">
                      Below Level I
                    </span>
                  )}
                  <span className="font-medium text-[var(--foreground-muted)]">
                    {!selectedHasValidWages
                      ? "Thresholds unavailable for this SOC"
                      : effectiveSalary <= 0
                        ? "Enter base salary above"
                        : selectedCountyNextDelta
                          ? `At $${effectiveSalary.toLocaleString()} · $${selectedCountyNextDelta.gap.toLocaleString()} below L${selectedCountyNextDelta.nextLevel}`
                          : `At $${effectiveSalary.toLocaleString()} · Highest tier`}
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Clear selected county overlay"
                onClick={() => {
                  setSelectedInfo(null);
                  setSelectedCountyFips("");
                  setCountyQuery("");
                }}
                className="-mr-1 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--foreground-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {[...MAP_COLOR_KEY].reverse().map((item) => {
                const amount =
                  item.level === 1
                    ? selectedCountyProps.l1
                    : item.level === 2
                      ? selectedCountyProps.l2
                      : item.level === 3
                        ? selectedCountyProps.l3
                        : selectedCountyProps.l4;
                const isQualified = selectedCountyLevel === item.level;
                return (
                  <div
                    key={item.short}
                    className={`rounded-lg border px-1.5 py-1.5 text-center ${
                      isQualified
                        ? item.cardTone
                        : "border-[var(--border-subtle)] bg-[var(--background-alt)] text-[var(--foreground)]"
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="text-[10px] font-bold">{item.short}</span>
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] font-bold tracking-tight">
                      ${amount.toLocaleString()}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {status === "ready" && (
        <section
          aria-label="Wage level calculator result"
          aria-live="polite"
          className="order-1 sm:order-4 rounded-[var(--radius-surface)] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4 shadow-[var(--shadow-surface)] sm:p-5"
        >
          {selectedCountyProps ? (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">
                      <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                      Your Wage Level Result
                    </span>
                    <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--foreground-muted)]">
                      SOC {socCode}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold tracking-tight text-[var(--foreground)]">
                    {selectedCountyProps.c}, {selectedCountyProps.s}
                  </h3>
                  <p className="text-xs font-medium text-[var(--foreground-muted)]">
                    {!selectedHasValidWages ? (
                      "OEWS prevailing wage thresholds are unavailable for this occupation in this county."
                    ) : (
                      <>
                        At <span className="font-mono font-bold text-[var(--foreground)]">${effectiveSalary.toLocaleString()}</span> base salary
                        {effectiveSalary <= 0
                          ? " · Enter annual base salary above to calculate your wage level"
                          : selectedCountyNextDelta
                            ? ` · $${selectedCountyNextDelta.gap.toLocaleString()} below Level ${selectedCountyNextDelta.nextLevel}`
                            : " · Highest OEWS tier reached"}
                      </>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!selectedHasValidWages ? (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700">
                      <AlertCircle className="h-4 w-4" aria-hidden="true" />
                      No OEWS data
                    </span>
                  ) : selectedCountyLevel >= 1 ? (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold ${
                        selectedCountyLevel === 4
                          ? "border-emerald-200 bg-emerald-50 text-[var(--brand-success)]"
                          : selectedCountyLevel === 3
                            ? "border-blue-200 bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]"
                            : selectedCountyLevel === 2
                              ? "border-amber-200 bg-amber-50 text-[var(--brand-accent)]"
                              : "border-red-200 bg-red-50 text-[var(--brand-warning)]"
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {WAGE_LEVEL_ODDS[selectedCountyLevel as 1 | 2 | 3 | 4].label} ({WAGE_LEVEL_ODDS[selectedCountyLevel as 1 | 2 | 3 | 4].entries}x · {WAGE_LEVEL_ODDS[selectedCountyLevel as 1 | 2 | 3 | 4].estOdds} est. odds)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-[var(--brand-warning)]">
                      <AlertCircle className="h-4 w-4" aria-hidden="true" />
                      Below Level I
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedInfo(null);
                      setSelectedCountyFips("");
                      setCountyQuery("");
                    }}
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white px-3 py-2 text-xs font-bold text-[var(--foreground-muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear county
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                {(
                  [
                    { level: 1, amount: selectedCountyProps.l1, entries: "1x", tone: "border-[var(--brand-warning)] bg-red-50/40" },
                    { level: 2, amount: selectedCountyProps.l2, entries: "2x", tone: "border-[var(--brand-accent)] bg-amber-50/40" },
                    { level: 3, amount: selectedCountyProps.l3, entries: "3x", tone: "border-[var(--brand-primary)] bg-[var(--brand-primary-muted)]/60" },
                    { level: 4, amount: selectedCountyProps.l4, entries: "4x", tone: "border-[var(--brand-success)] bg-emerald-50/50" },
                  ] as const
                ).map((tier) => {
                  const isQualified = selectedCountyLevel === tier.level;
                  return (
                    <div
                      key={tier.level}
                      className={`rounded-xl border px-3.5 py-3 transition-colors ${
                        isQualified
                          ? `${tier.tone} shadow-sm`
                          : "border-[var(--border-subtle)] bg-[var(--background-alt)]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[var(--foreground)]">Level {tier.level}</span>
                        <span className="text-[var(--foreground-muted)]">{tier.entries}</span>
                      </div>
                      <p className="mt-1 font-mono text-base font-bold text-[var(--foreground)]">
                        ${tier.amount.toLocaleString()}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">
                  <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                  National Wage Level Calculator
                </span>
                <h3 className="text-base font-bold tracking-tight text-[var(--foreground)] sm:text-lg">
                  {jobTitle || socCode} at <span className="font-mono">${effectiveSalary.toLocaleString()}</span> across {wageDistribution.totalCounties.toLocaleString()} counties
                </h3>
                <p className="text-xs font-medium text-[var(--foreground-muted)]">
                  Select a State &amp; County above or click any county on the map to inspect exact Level I–IV thresholds.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:shrink-0">
                {[
                  { label: "Level IV (4x)", count: wageDistribution.level4, color: "text-[var(--brand-success)]" },
                  { label: "Level III (3x)", count: wageDistribution.level3, color: "text-[var(--brand-primary)]" },
                  { label: "Level II (2x)", count: wageDistribution.level2, color: "text-[var(--brand-accent)]" },
                  { label: "Level I (1x)", count: wageDistribution.level1, color: "text-[var(--brand-warning)]" },
                  { label: "Below L1", count: wageDistribution.belowLevel1, color: "text-[var(--foreground-muted)]" },
                ].map((bucket) => (
                  <div
                    key={bucket.label}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--background-alt)] px-3 py-2 text-center"
                  >
                    <p className={`font-mono text-sm font-bold ${bucket.color}`}>{bucket.count.toLocaleString()}</p>
                    <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--foreground-muted)]">
                      {bucket.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {status === "ready" && (
        <section role="group" aria-label="Estimated registration odds legend" className="order-5 rounded-[var(--radius-surface)] border border-[var(--border-subtle)] bg-[var(--surface-floating)] p-3 shadow-[var(--shadow-surface)] sm:hidden">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h4 className="text-xs font-bold text-[var(--foreground)]">Estimated registration odds</h4>
              <p className="mt-1 text-[10px] leading-relaxed text-[var(--foreground-muted)]">Weighted-entry estimates, not a guarantee of selection.</p>
            </div>
            <a href={FR_RULE_URL} target="_blank" rel="noopener noreferrer" className="shrink-0 text-[10px] font-bold text-[var(--brand-primary)] underline underline-offset-2">Rule source</a>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-1.5">
            {MAP_COLOR_KEY.map((item) => (
              <div key={item.short} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--background-alt)] px-1.5 py-2 text-center">
                <span className="inline-flex items-center justify-center gap-1 text-[11px] font-bold text-[var(--foreground)]">
                  <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: item.color }} aria-hidden="true" />
                  {item.short}
                </span>
                <span className="mt-0.5 block text-[10px] font-medium text-[var(--foreground-muted)]">{item.entries}</span>
                <span className="mt-1 block font-mono text-[11px] font-bold" style={{ color: item.textColor }}>{item.odds}</span>
              </div>
            ))}
          </div>
        </section>
      )}

    </div>
  );
}

function LevelRow({
  level,
  amount,
  activeLevel,
  tone,
}: {
  level: 1 | 2 | 3 | 4;
  amount: number;
  activeLevel: number;
  tone: "success" | "primary" | "accent" | "warning";
}) {
  const isActive = activeLevel === level;
  const isLower = activeLevel < level && activeLevel !== 0;

  // We map the tones directly to our CSS variables for consistent theming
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

  return (
    <div
      className={`rounded-xl border px-3 py-2.5 transition-all duration-200 ${
        isActive 
          ? `${activeClasses[tone]} ring-1 ring-[var(--border-subtle)] shadow-sm scale-[1.02] my-2` 
          : "border-transparent bg-[var(--background-alt)]"
      } ${isLower ? "opacity-60 grayscale-[50%]" : ""}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className={`inline-flex items-center justify-center min-w-8 h-6 px-2 rounded-md text-[11px] font-bold ${isActive ? badgeClasses[tone] : "bg-white text-[var(--foreground-muted)] border border-[var(--border-subtle)]"}`}>
            L{level}
          </span>
          <span className={`text-[13px] font-bold ${isActive ? "text-[var(--foreground)]" : "text-[var(--foreground-muted)]"}`}>
            Level {level}
          </span>
          {isActive && <CheckCircle2 className={`w-4 h-4 ${tone === 'success' ? 'text-[var(--brand-success)]' : tone === 'primary' ? 'text-[var(--brand-primary)]' : tone === 'accent' ? 'text-[var(--brand-accent)]' : 'text-[var(--brand-warning)]'}`} aria-hidden="true" />}
        </div>
        <span className={`text-[13px] font-mono font-bold ${isActive ? "text-[var(--foreground)]" : "text-[var(--foreground-muted)]"}`}>
          ${amount.toLocaleString()}
        </span>
      </div>
    </div>
  );
}
