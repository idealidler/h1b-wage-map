"use client";

import { useCallback, useEffect, useState, useRef, useMemo } from "react";
import Map, { Source, Layer, Popup, NavigationControl, GeolocateControl, MapRef } from "react-map-gl";
import type { ExpressionSpecification } from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import bbox from "@turf/bbox";
import { feature as topojsonFeature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import { AlertCircle, ArrowRight, Loader2, X } from "lucide-react";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { trackEvent } from "@/lib/analytics";
import {
  compareWageLevels,
  findCountyWagesByFips,
  getBaseSocCode,
  getNextWageTierDelta,
  getWageLevel,
  getWageLevelOdds,
  hasValidWageThresholds,
  hydrateWageMap,
} from "@/lib/soc";
import {
  COLORS,
  MAP_COLOR_KEY,
  getSolidTierColor,
  padFips,
  type ActivePopupData,
  type MapViewMode,
  type StateLocationGroup,
  type WageData,
  type WageFeatureProperties,
} from "@/components/wage-map/types";
import CountyCombobox from "@/components/wage-map/CountyCombobox";
import { DesktopFloatingLegend, MapModeToolbar, MobileLegend } from "@/components/wage-map/MapLegend";
import CountyPopupContent, { LevelRow } from "@/components/wage-map/CountyPopupContent";
import DistributionBar from "@/components/wage-map/DistributionBar";
import CountyResultCard from "@/components/wage-map/CountyResultCard";
import CountyCompareTray from "@/components/wage-map/CountyCompareTray";

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
const COUNTIES_METADATA_URL = "/counties.json";
const TOPOJSON_URL = "/county-geometry-v3.topojson";
const LOCAL_GEOJSON_URL = "/county-geometry-v2.geojson";
const FALLBACK_GEOJSON_URL = "https://raw.githubusercontent.com/plotly/datasets/master/geojson-counties-fips.json";
const MAP_REQUEST_TIMEOUT_MS = 15_000;
const MAX_PINNED_COUNTIES = 4;

let cachedGeoJson: GeoJSON.FeatureCollection | null = null;
let geoJsonRequest: Promise<GeoJSON.FeatureCollection> | null = null;
let cachedCounties: Record<string, [string, string]> | null = null;
let countiesRequest: Promise<Record<string, [string, string]>> | null = null;
const wageDataCache = new globalThis.Map<string, Record<string, WageData>>();
const wageDataRequests = new globalThis.Map<string, Promise<Record<string, WageData>>>();
const projectedDataCache = new globalThis.Map<string, Record<string, WageData>>();
const projectedDataRequests = new globalThis.Map<string, Promise<Record<string, WageData>>>();

type RawWagePayload = Record<string, [number, number, number, number] | WageData>;

async function loadCountiesMetadata(): Promise<Record<string, [string, string]>> {
  if (cachedCounties) return cachedCounties;
  if (!countiesRequest) {
    countiesRequest = fetchJsonWithRetry<Record<string, [string, string]>>(
      COUNTIES_METADATA_URL,
      "Failed to load county metadata"
    )
      .then((data) => {
        if (!data || Object.keys(data).length === 0) {
          throw new Error("County metadata is empty");
        }
        cachedCounties = data;
        return data;
      })
      .catch((error) => {
        countiesRequest = null;
        throw error;
      });
  }
  return countiesRequest;
}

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
    geoJsonRequest = Promise.resolve()
      .then(async () => {
        try {
          const topology = await fetchJsonWithRetry<Topology<{ counties: GeometryCollection }>>(
            TOPOJSON_URL,
            "Failed to load map geometry"
          );
          if (topology?.type === "Topology" && topology.objects?.counties) {
            const decoded = topojsonFeature(topology, topology.objects.counties) as GeoJSON.FeatureCollection;
            if (isValidGeoJson(decoded)) {
              cachedGeoJson = decoded;
              return decoded;
            }
          }
          throw new Error("Invalid TopoJSON payload");
        } catch (topoError) {
          console.warn("TopoJSON map geometry failed to load; falling back to local GeoJSON.", topoError);
        }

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
      })
      .catch((error) => {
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

  const request = Promise.all([
    loadCountiesMetadata(),
    fetchJsonWithRetry<RawWagePayload>(`/jobs-2026-27/${baseSocCode}.json`, "No wage data found"),
  ])
    .then(([counties, raw]) => {
      const data = hydrateWageMap(raw, counties);
      if (Object.keys(data).length === 0) throw new Error("No wage data found");
      wageDataCache.set(baseSocCode, data);
      return data;
    })
    .finally(() => wageDataRequests.delete(baseSocCode));

  wageDataRequests.set(baseSocCode, request);
  return request;
}

async function loadProjectedWageData(baseSocCode: string): Promise<Record<string, WageData>> {
  const cached = projectedDataCache.get(baseSocCode);
  if (cached) return cached;
  const pending = projectedDataRequests.get(baseSocCode);
  if (pending) return pending;

  const request = Promise.all([
    loadCountiesMetadata(),
    fetchJsonWithRetry<RawWagePayload>(`/jobs-2027-est/${baseSocCode}.json`, "No projected wage data found"),
  ])
    .then(([counties, raw]) => {
      const data = hydrateWageMap(raw, counties);
      if (Object.keys(data).length === 0) return {};
      projectedDataCache.set(baseSocCode, data);
      return data;
    })
    .catch((error) => {
      console.warn("Projected Feb 2027 wage data unavailable; continuing with active dataset.", error);
      return {};
    })
    .finally(() => projectedDataRequests.delete(baseSocCode));

  projectedDataRequests.set(baseSocCode, request);
  return request;
}

interface WageMapProps {
  socCode: string;
  jobTitle?: string;
  userSalary: number;
  selectedState?: string;
  selectedCountyFips?: string;
  mapViewMode?: MapViewMode;
  pinnedFips?: string[];
  onStateChange?: (stateCode: string) => void;
  onCountyChange?: (fips: string, stateCode?: string) => void;
  onModeChange?: (mode: MapViewMode) => void;
  onPinnedFipsChange?: (fipsList: string[]) => void;
}

export default function WageMap({
  socCode,
  jobTitle,
  userSalary,
  selectedState: controlledState,
  selectedCountyFips: controlledFips,
  mapViewMode: controlledMode,
  pinnedFips: controlledPinned,
  onStateChange,
  onCountyChange,
  onModeChange,
  onPinnedFipsChange,
}: WageMapProps) {
  const mapRef = useRef<MapRef>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const lastZoomedFipsRef = useRef<string>("");
  const lastZoomedStateRef = useRef<string>("");
  const activeBaseSocRef = useRef<string>("");

  const [geoJson, setGeoJson] = useState<GeoJSON.FeatureCollection | null>(null);
  const [wageMapData, setWageMapData] = useState<Record<string, WageData>>({});
  const [projectedMapData, setProjectedMapData] = useState<Record<string, WageData>>({});
  const [projectedLoadedForSoc, setProjectedLoadedForSoc] = useState<string>("");
  const [isProjectedLoading, setIsProjectedLoading] = useState(false);

  const [internalMode, setInternalMode] = useState<MapViewMode>("current");
  const [internalState, setInternalState] = useState<string>("");
  const [internalFips, setInternalFips] = useState<string>("");
  const [internalPinned, setInternalPinned] = useState<string[]>([]);

  const mapViewMode = controlledMode ?? internalMode;
  const selectedState = controlledState ?? internalState;
  const selectedCountyFips = controlledFips ?? internalFips;
  const pinnedFips = controlledPinned ?? internalPinned;

  const setMapViewMode = useCallback(
    (mode: MapViewMode) => {
      if (onModeChange) onModeChange(mode);
      else setInternalMode(mode);
    },
    [onModeChange]
  );

  const setSelectedState = useCallback(
    (stateCode: string) => {
      if (onStateChange) onStateChange(stateCode);
      else setInternalState(stateCode);
    },
    [onStateChange]
  );

  const setSelectedCountyFips = useCallback(
    (fips: string, stateCode?: string) => {
      if (onCountyChange) onCountyChange(fips, stateCode);
      else {
        setInternalFips(fips);
        if (stateCode !== undefined) setInternalState(stateCode);
      }
    },
    [onCountyChange]
  );

  const setPinnedFips = useCallback(
    (next: string[]) => {
      if (onPinnedFipsChange) onPinnedFipsChange(next);
      else setInternalPinned(next);
    },
    [onPinnedFipsChange]
  );

  const [hoverInfo, setHoverInfo] = useState<ActivePopupData | null>(null);
  const [selectedInfo, setSelectedInfo] = useState<ActivePopupData | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "ready">("idle");
  const [mapGestureMode, setMapGestureMode] = useState<"desktop" | "touch" | null>(null);
  const [isCompactMobile, setIsCompactMobile] = useState(false);
  const [loadError, setLoadError] = useState<"geometry" | "wage" | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [isMapNearViewport, setIsMapNearViewport] = useState<boolean>(
    Boolean(controlledState || controlledFips || controlledMode === "projected2027")
  );
  const [retryNonce, setRetryNonce] = useState(0);

  const debouncedSalary = useDebounce(userSalary, 150);
  const baseSocCode = getBaseSocCode(socCode);

  useEffect(() => {
    activeBaseSocRef.current = baseSocCode;
  }, [baseSocCode]);

  // Clear local popup/zoom state whenever parent clears controlled county/state (e.g. Reset benchmark or browser Back)
  useEffect(() => {
    if (controlledFips === undefined || controlledFips) return;
    lastZoomedFipsRef.current = "";
    const timer = window.setTimeout(() => {
      setSelectedInfo(null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [controlledFips]);

  useEffect(() => {
    if (controlledState === undefined || controlledState) return;
    lastZoomedStateRef.current = "";
  }, [controlledState]);

  useEffect(() => {
    if (isMapNearViewport) return;
    if (selectedState || selectedCountyFips || mapViewMode === "projected2027") {
      const timer = window.setTimeout(() => setIsMapNearViewport(true), 0);
      return () => window.clearTimeout(timer);
    }
    const target = mapContainerRef.current;
    if (!target || typeof IntersectionObserver === "undefined") {
      const timer = window.setTimeout(() => setIsMapNearViewport(true), 0);
      return () => window.clearTimeout(timer);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsMapNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [isMapNearViewport, mapViewMode, selectedCountyFips, selectedState]);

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

    return () => {
      window.clearTimeout(timer);
      touchQuery.removeEventListener("change", syncViewportFlags);
      compactQuery.removeEventListener("change", syncViewportFlags);
    };
  }, []);

  // Load active 2026–27 wage data immediately; load county TopoJSON once map nears viewport
  useEffect(() => {
    if (!baseSocCode) return;
    let isMounted = true;
    let settled = false;
    const cachedWageData = wageDataCache.get(baseSocCode);
    const cachedProj = projectedDataCache.get(baseSocCode);
    const statusTimer = setTimeout(() => {
      if (!isMounted || settled) return;
      setLoadError(null);
      setMapError(null);
      setStatus(cachedWageData ? "ready" : "loading");
      if (cachedProj) {
        setProjectedMapData(cachedProj);
        setProjectedLoadedForSoc(baseSocCode);
      } else {
        setProjectedMapData({});
        setProjectedLoadedForSoc("");
      }
    }, 0);

    const fetchPrimaryData = async () => {
      try {
        const wageData = await loadWageData(baseSocCode);
        if (isMounted) {
          settled = true;
          clearTimeout(statusTimer);
          setLoadError(null);
          setMapError(null);
          setWageMapData(wageData);
          if (cachedProj) {
            setProjectedMapData(cachedProj);
            setProjectedLoadedForSoc(baseSocCode);
          } else {
            setProjectedMapData({});
            setProjectedLoadedForSoc("");
          }
          setStatus("ready");
        }
      } catch {
        if (isMounted) {
          settled = true;
          clearTimeout(statusTimer);
          setLoadError("wage");
          setStatus("error");
          trackEvent("map_load_error", { error_type: "wage", soc_code: baseSocCode });
        }
      }
    };

    void fetchPrimaryData();
    return () => {
      clearTimeout(statusTimer);
      isMounted = false;
    };
  }, [baseSocCode, retryNonce]);

  useEffect(() => {
    if (!isMapNearViewport || geoJson) return;
    let isMounted = true;
    loadGeoJson()
      .then((mapGeometry) => {
        if (isMounted) setGeoJson(mapGeometry);
      })
      .catch(() => {
        if (isMounted) {
          setLoadError("geometry");
          setStatus("error");
          trackEvent("map_load_error", { error_type: "geometry", soc_code: activeBaseSocRef.current });
        }
      });
    return () => {
      isMounted = false;
    };
  }, [geoJson, isMapNearViewport, retryNonce]);

  const ensureProjectedLoaded = useCallback(
    (soc: string) => {
      if (!soc || projectedLoadedForSoc === soc) return;
      const cached = projectedDataCache.get(soc);
      if (cached) {
        if (activeBaseSocRef.current === soc) {
          setProjectedMapData(cached);
          setProjectedLoadedForSoc(soc);
        }
        return;
      }
      setIsProjectedLoading(true);
      void loadProjectedWageData(soc)
        .then((data) => {
          // Ignore stale responses if the user switched SOC codes while fetching
          if (activeBaseSocRef.current !== soc) return;
          if (Object.keys(data).length > 0) {
            setProjectedMapData(data);
            setProjectedLoadedForSoc(soc);
          }
        })
        .finally(() => {
          if (activeBaseSocRef.current === soc) {
            setIsProjectedLoading(false);
          }
        });
    },
    [projectedLoadedForSoc]
  );

  // Demand-load projected Feb 2027 dataset only when mode is toggled, a county is selected, or pins exist
  useEffect(() => {
    if (status !== "ready" || !baseSocCode || projectedLoadedForSoc === baseSocCode) return;
    if (mapViewMode === "projected2027" || Boolean(selectedCountyFips) || pinnedFips.length > 0) {
      const timer = window.setTimeout(() => {
        ensureProjectedLoaded(baseSocCode);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [baseSocCode, ensureProjectedLoaded, mapViewMode, pinnedFips.length, projectedLoadedForSoc, selectedCountyFips, status]);

  const hasProjectedDataset =
    projectedLoadedForSoc === baseSocCode && Object.keys(projectedMapData).length > 0;
  const activeMapMode: MapViewMode = hasProjectedDataset ? mapViewMode : "current";
  const isEstimatedOnlyMode = activeMapMode === "projected2027";

  const geoData = useMemo<GeoJSON.FeatureCollection | null>(() => {
    if (!geoJson || Object.keys(wageMapData).length === 0) return null;

    const processedFeatures = geoJson.features.map((feature) => {
      const featureId = feature.id != null ? String(feature.id) : "";
      const countyWages = findCountyWagesByFips(wageMapData, featureId);
      const projectedWages = hasProjectedDataset
        ? findCountyWagesByFips(projectedMapData, featureId)
        : null;

      const newProps = { ...(feature.properties || {}), fips: featureId } as Partial<WageFeatureProperties>;
      if (countyWages) {
        Object.assign(newProps, countyWages);
      }
      if (projectedWages) {
        newProps.p1 = projectedWages.l1;
        newProps.p2 = projectedWages.l2;
        newProps.p3 = projectedWages.l3;
        newProps.p4 = projectedWages.l4;
      }

      return { ...feature, properties: newProps };
    });

    return { type: "FeatureCollection", features: processedFeatures };
  }, [geoJson, hasProjectedDataset, projectedMapData, wageMapData]);

  const effectiveSalary = Number.isFinite(userSalary) && userSalary > 0 ? userSalary : 0;

  const fillColorExpression = useMemo<ExpressionSpecification>(() => {
    if (activeMapMode === "projected2027") {
      return [
        "case",
        ["!", ["has", "p1"]],
        COLORS.NONE,
        ["<=", ["get", "p1"], 0],
        COLORS.NONE,
        ["<=", debouncedSalary, 0],
        COLORS.BELOW_L1,
        [">=", debouncedSalary, ["get", "p4"]],
        COLORS.L4,
        [">=", debouncedSalary, ["get", "p3"]],
        COLORS.L3,
        [">=", debouncedSalary, ["get", "p2"]],
        COLORS.L2,
        [">=", debouncedSalary, ["get", "p1"]],
        COLORS.L1,
        COLORS.BELOW_L1,
      ];
    }

    return [
      "case",
      ["!", ["has", "l1"]],
      COLORS.NONE,
      ["<=", ["get", "l1"], 0],
      COLORS.NONE,
      ["<=", debouncedSalary, 0],
      COLORS.BELOW_L1,
      [">=", debouncedSalary, ["get", "l4"]],
      COLORS.L4,
      [">=", debouncedSalary, ["get", "l3"]],
      COLORS.L3,
      [">=", debouncedSalary, ["get", "l2"]],
      COLORS.L2,
      [">=", debouncedSalary, ["get", "l1"]],
      COLORS.L1,
      COLORS.BELOW_L1,
    ];
  }, [activeMapMode, debouncedSalary]);

  const locationList = useMemo<StateLocationGroup[]>(() => {
    if (Object.keys(wageMapData).length === 0) return [];
    const stateMap: Record<string, { name: string; fips: number }[]> = {};
    Object.entries(wageMapData).forEach(([fips, data]) => {
      if (!data.s || !data.c || !hasValidWageThresholds(data)) return;
      if (!stateMap[data.s]) stateMap[data.s] = [];
      stateMap[data.s].push({ name: data.c, fips: Number(fips) });
    });
    return Object.keys(stateMap)
      .sort()
      .map((state) => ({
        state,
        counties: stateMap[state].sort((a, b) => a.name.localeCompare(b.name)),
      }));
  }, [wageMapData]);

  const handleJumpToState = useCallback(
    (stateCode: string) => {
      if (!geoData || !mapRef.current) return;
      const stateFeatures = geoData.features.filter(
        (f) => (f.properties as Partial<WageFeatureProperties>).s === stateCode
      );
      if (stateFeatures.length > 0) {
        const [minLng, minLat, maxLng, maxLat] = bbox({
          type: "FeatureCollection",
          features: stateFeatures,
        });
        mapRef.current.fitBounds(
          [
            [minLng, minLat],
            [maxLng, maxLat],
          ],
          { padding: 40, duration: 1500 }
        );
        lastZoomedStateRef.current = stateCode;
      }
    },
    [geoData]
  );

  const handleJumpToCounty = useCallback(
    (fips: string, shouldScrollMobile = false) => {
      if (!geoData) return;
      const targetFips = Number.parseInt(fips, 10);
      const feature = geoData.features.find((f) => {
        const featureId = f.id != null ? String(f.id) : "";
        const numericId = Number.parseInt(featureId, 10);
        return numericId === targetFips || featureId === fips;
      });
      if (!feature) return;

      const [minLng, minLat, maxLng, maxLat] = bbox(feature);
      const isMobile = window.matchMedia("(max-width: 639px)").matches;
      if (mapRef.current && !mapError) {
        mapRef.current.fitBounds(
          [
            [minLng, minLat],
            [maxLng, maxLat],
          ],
          {
            padding: isMobile
              ? { top: 24, bottom: 185, left: 24, right: 24 }
              : { top: 320, bottom: 50, left: 50, right: 50 },
            maxZoom: 9.5,
            duration: 1500,
          }
        );
      }
      setSelectedInfo({
        longitude: (minLng + maxLng) / 2,
        latitude: (minLat + maxLat) / 2,
        properties: feature.properties as WageFeatureProperties,
      });
      setHoverInfo(null);
      lastZoomedFipsRef.current = padFips(fips);

      if (shouldScrollMobile && isMobile) {
        requestAnimationFrame(() => {
          mapContainerRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
      }
    },
    [geoData, mapError]
  );

  // Sync URL-provided initial/updated county & state selections onto the map once ready
  useEffect(() => {
    if (status !== "ready" || !geoData) return;
    if (selectedCountyFips) {
      const normalized = padFips(selectedCountyFips);
      if (lastZoomedFipsRef.current !== normalized) {
        const timer = window.setTimeout(() => {
          handleJumpToCounty(normalized, false);
        }, 0);
        return () => window.clearTimeout(timer);
      }
    } else if (selectedState && isMapLoaded && lastZoomedStateRef.current !== selectedState) {
      const timer = window.setTimeout(() => {
        handleJumpToState(selectedState);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [geoData, handleJumpToCounty, handleJumpToState, isMapLoaded, selectedCountyFips, selectedState, status]);

  const liveSelectedCountyProps = useMemo<WageFeatureProperties | null>(() => {
    if (!selectedCountyFips) return null;
    if (Object.keys(wageMapData).length > 0) {
      const fresh = findCountyWagesByFips(wageMapData, selectedCountyFips);
      const freshProjected = hasProjectedDataset
        ? findCountyWagesByFips(projectedMapData, selectedCountyFips)
        : null;
      if (fresh) {
        return {
          ...fresh,
          fips: padFips(selectedCountyFips),
          ...(freshProjected
            ? { p1: freshProjected.l1, p2: freshProjected.l2, p3: freshProjected.l3, p4: freshProjected.l4 }
            : {}),
        };
      }
      if (selectedInfo?.properties) {
        return { ...selectedInfo.properties, l1: 0, l2: 0, l3: 0, l4: 0, p1: 0, p2: 0, p3: 0, p4: 0 };
      }
      return null;
    }
    return selectedInfo?.properties ?? null;
  }, [hasProjectedDataset, projectedMapData, selectedCountyFips, selectedInfo, wageMapData]);

  const activePopup = selectedInfo || hoverInfo;
  const activePopupProps =
    activePopup && selectedInfo && liveSelectedCountyProps
      ? liveSelectedCountyProps
      : activePopup?.properties ?? null;

  const activePopupProjected = useMemo<WageData | null>(() => {
    if (!activePopupProps || !hasProjectedDataset) return null;
    if (
      typeof activePopupProps.p1 === "number" &&
      typeof activePopupProps.p2 === "number" &&
      typeof activePopupProps.p3 === "number" &&
      typeof activePopupProps.p4 === "number"
    ) {
      return {
        c: activePopupProps.c,
        s: activePopupProps.s,
        l1: activePopupProps.p1,
        l2: activePopupProps.p2,
        l3: activePopupProps.p3,
        l4: activePopupProps.p4,
      };
    }
    return findCountyWagesByFips(projectedMapData, activePopupProps.fips);
  }, [activePopupProps, hasProjectedDataset, projectedMapData]);

  const activePopupHasValidWages = activePopupProps ? hasValidWageThresholds(activePopupProps) : false;
  const activePopupHasValidProjected = activePopupProjected
    ? hasValidWageThresholds(activePopupProjected)
    : false;
  const activePopupLevel = activePopupProps ? getWageLevel(effectiveSalary, activePopupProps) : 0;
  const activePopupProjectedLevel = activePopupProjected
    ? getWageLevel(effectiveSalary, activePopupProjected)
    : 0;
  const activePopupComparison =
    activePopupProps && activePopupProjected
      ? compareWageLevels(effectiveSalary, activePopupProps, activePopupProjected)
      : null;

  const selectedCountyProps = liveSelectedCountyProps;
  const selectedCountyProjected = useMemo<WageData | null>(() => {
    if (!selectedCountyProps || !hasProjectedDataset) return null;
    if (
      typeof selectedCountyProps.p1 === "number" &&
      typeof selectedCountyProps.p2 === "number" &&
      typeof selectedCountyProps.p3 === "number" &&
      typeof selectedCountyProps.p4 === "number"
    ) {
      return {
        c: selectedCountyProps.c,
        s: selectedCountyProps.s,
        l1: selectedCountyProps.p1,
        l2: selectedCountyProps.p2,
        l3: selectedCountyProps.p3,
        l4: selectedCountyProps.p4,
      };
    }
    return findCountyWagesByFips(projectedMapData, selectedCountyProps.fips);
  }, [hasProjectedDataset, projectedMapData, selectedCountyProps]);

  const selectedHasValidWages = selectedCountyProps ? hasValidWageThresholds(selectedCountyProps) : false;
  const selectedHasValidProjected = selectedCountyProjected
    ? hasValidWageThresholds(selectedCountyProjected)
    : false;
  const selectedCountyLevel = selectedCountyProps ? getWageLevel(effectiveSalary, selectedCountyProps) : 0;
  const selectedCountyProjectedLevel = selectedCountyProjected
    ? getWageLevel(effectiveSalary, selectedCountyProjected)
    : 0;
  const selectedCountyNextDelta = selectedCountyProps
    ? getNextWageTierDelta(effectiveSalary, selectedCountyProps)
    : null;
  const selectedCountyProjectedNextDelta = selectedCountyProjected
    ? getNextWageTierDelta(effectiveSalary, selectedCountyProjected)
    : null;
  const selectedCountyComparison =
    selectedCountyProps && selectedCountyProjected
      ? compareWageLevels(effectiveSalary, selectedCountyProps, selectedCountyProjected)
      : null;

  const salaryNeededToKeepCurrentLevel = useMemo(() => {
    if (
      !selectedCountyProjected ||
      !selectedHasValidProjected ||
      selectedCountyLevel < 1 ||
      selectedCountyProjectedLevel >= selectedCountyLevel
    ) {
      return null;
    }
    const targetKey = `l${selectedCountyLevel}` as "l1" | "l2" | "l3" | "l4";
    const targetThreshold = selectedCountyProjected[targetKey];
    const gap = Math.round(targetThreshold - effectiveSalary);
    return gap > 0 ? { level: selectedCountyLevel, targetThreshold, gap } : null;
  }, [
    effectiveSalary,
    selectedCountyLevel,
    selectedCountyProjected,
    selectedCountyProjectedLevel,
    selectedHasValidProjected,
  ]);

  const handleClearCounty = () => {
    setSelectedInfo(null);
    lastZoomedFipsRef.current = "";
    setSelectedCountyFips("");
  };

  const handleTogglePinCounty = (fips: string) => {
    const normalized = padFips(fips);
    if (pinnedFips.includes(normalized)) {
      setPinnedFips(pinnedFips.filter((item) => item !== normalized));
    } else if (pinnedFips.length < MAX_PINNED_COUNTIES) {
      ensureProjectedLoaded(baseSocCode);
      setPinnedFips([...pinnedFips, normalized]);
    }
  };

  const mapStatusMessage =
    status === "loading"
      ? "Updating wage data."
      : status === "error"
        ? "Wage data is unavailable for this occupation."
        : status === "ready"
          ? `Wage data loaded for ${jobTitle || "the selected occupation"}.`
          : "Select an occupation to load wage data.";

  return (
    <div className="flex flex-col gap-2 h-full">
      <CountyCombobox
        locationList={locationList}
        selectedState={selectedState}
        selectedCountyFips={selectedCountyFips}
        disabled={status !== "ready"}
        onSelectState={(nextState) => {
          setSelectedState(nextState);
          setSelectedInfo(null);
          lastZoomedFipsRef.current = "";
          setSelectedCountyFips("", nextState);
          if (nextState) handleJumpToState(nextState);
        }}
        onSelectCounty={(nextFips) => {
          ensureProjectedLoaded(baseSocCode);
          setSelectedCountyFips(nextFips, selectedState);
          handleJumpToCounty(nextFips, true);
        }}
        onClearCounty={handleClearCounty}
      />

      <MapModeToolbar
        activeMapMode={activeMapMode}
        isProjectedLoading={isProjectedLoading}
        onChangeMode={(mode) => {
          if (mode === "projected2027") ensureProjectedLoaded(baseSocCode);
          setMapViewMode(mode);
        }}
      />

      {/* Map Container */}
      <div
        ref={mapContainerRef}
        aria-busy={status === "loading"}
        aria-label="Interactive county wage map"
        role="region"
        className="order-4 sm:order-3 h-[420px] sm:h-[500px] md:h-[650px] w-full rounded-[var(--radius-surface)] overflow-hidden relative bg-[var(--background-alt)] border border-[var(--border-subtle)] shadow-[var(--shadow-surface)]"
      >
        <p className="sr-only" aria-live="polite">
          {mapStatusMessage}
        </p>
        {!TOKEN && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 backdrop-blur-sm z-50">
            <AlertCircle className="w-10 h-10 text-[var(--brand-warning)] mb-3" />
            <p className="text-[var(--foreground)] font-bold text-lg">Missing Mapbox Token</p>
          </div>
        )}
        {status === "loading" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/55 z-40 backdrop-blur-[2px]">
            <Loader2 className="w-8 h-8 text-[var(--brand-primary)] animate-spin mb-3" />
            <span className="text-sm font-bold text-[var(--foreground)] tracking-wide">
              Updating wage data...
            </span>
            <span className="mt-1 text-xs font-medium text-[var(--foreground-muted)]">
              Your map stays visible while the new role loads.
            </span>
          </div>
        )}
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
            <button
              type="button"
              onClick={() => setRetryNonce((current) => current + 1)}
              className="btn-secondary mt-4 !min-h-10 !px-4 !py-2 text-sm"
            >
              Try again
            </button>
          </div>
        )}

        {mapError && status !== "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/95 z-40 px-4 text-center backdrop-blur-md">
            <AlertCircle className="w-10 h-10 text-[var(--brand-accent)] mb-3" aria-hidden="true" />
            <p className="text-[var(--foreground)] font-bold text-lg">Interactive map unavailable</p>
            <p className="text-sm text-[var(--foreground-muted)] mt-1.5 max-w-md">{mapError}</p>
            {activePopup && activePopupProps && (
              <div className="mt-4 w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-white p-4 text-left shadow-sm">
                <p className="font-bold text-[var(--foreground)]">
                  {activePopupProps.c}, {activePopupProps.s}
                </p>
                <div className="mt-2 space-y-1.5">
                  <LevelRow
                    level={4}
                    amount={activePopupProps.l4}
                    projectedAmount={activePopupProjected?.l4}
                    activeLevel={activePopupLevel}
                    projectedActiveLevel={activePopupProjectedLevel}
                    tone="success"
                    estimatedOnly={isEstimatedOnlyMode}
                  />
                  <LevelRow
                    level={3}
                    amount={activePopupProps.l3}
                    projectedAmount={activePopupProjected?.l3}
                    activeLevel={activePopupLevel}
                    projectedActiveLevel={activePopupProjectedLevel}
                    tone="primary"
                    estimatedOnly={isEstimatedOnlyMode}
                  />
                  <LevelRow
                    level={2}
                    amount={activePopupProps.l2}
                    projectedAmount={activePopupProjected?.l2}
                    activeLevel={activePopupLevel}
                    projectedActiveLevel={activePopupProjectedLevel}
                    tone="accent"
                    estimatedOnly={isEstimatedOnlyMode}
                  />
                  <LevelRow
                    level={1}
                    amount={activePopupProps.l1}
                    projectedAmount={activePopupProjected?.l1}
                    activeLevel={activePopupLevel}
                    projectedActiveLevel={activePopupProjectedLevel}
                    tone="warning"
                    estimatedOnly={isEstimatedOnlyMode}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {status === "ready" && <DesktopFloatingLegend isEstimatedOnlyMode={isEstimatedOnlyMode} />}

        {mapGestureMode !== null && (
          <Map
            key={mapGestureMode}
            ref={mapRef}
            cooperativeGestures={mapGestureMode === "touch"}
            initialViewState={{ longitude: -96, latitude: 37.8, zoom: 3.5 }}
            style={{ width: "100%", height: "100%" }}
            mapStyle="mapbox://styles/mapbox/light-v11"
            mapboxAccessToken={TOKEN}
            interactiveLayerIds={["county-fill"]}
            onLoad={() => setIsMapLoaded(true)}
            onError={() => {
              setMapError(
                "Map tiles or WebGL rendering could not initialize. Use the state and county selectors above to check exact thresholds."
              );
              trackEvent("map_load_error", { error_type: "webgl_tiles", soc_code: baseSocCode });
            }}
            onMove={(evt) => {
              if (evt.originalEvent && hoverInfo) setHoverInfo(null);
            }}
            onMouseMove={(event) => {
              if (selectedInfo || isCompactMobile) return;
              const { features, lngLat } = event;
              const f = features && features[0];
              const hasValue = activeMapMode === "projected2027" ? f?.properties?.p1 || f?.properties?.l1 : f?.properties?.l1;
              if (f && hasValue) {
                setHoverInfo({
                  longitude: lngLat.lng,
                  latitude: lngLat.lat,
                  properties: f.properties as WageFeatureProperties,
                });
              } else {
                setHoverInfo(null);
              }
            }}
            onMouseLeave={() => !selectedInfo && setHoverInfo(null)}
            onClick={(event) => {
              const { features, lngLat } = event;
              const f = features && features[0];
              if (f && f.properties?.l1) {
                const props = f.properties as WageFeatureProperties;
                const fips = props.fips || (f.id != null ? String(f.id) : "");
                const padded = fips ? padFips(fips) : "";
                ensureProjectedLoaded(baseSocCode);
                setSelectedInfo({ longitude: lngLat.lng, latitude: lngLat.lat, properties: props });
                lastZoomedFipsRef.current = padded;
                if (padded) setSelectedCountyFips(padded, props.s || selectedState);
                trackEvent("county_selected", {
                  fips: padded || undefined,
                  state_code: props.s || selectedState || undefined,
                  soc_code: baseSocCode,
                  map_mode: mapViewMode,
                  source: "map_click",
                });
                setHoverInfo(null);
              } else {
                handleClearCounty();
              }
            }}
          >
            <GeolocateControl position="top-right" />
            <NavigationControl position="top-right" showCompass={false} />

            <Source
              id="county-wage-source"
              type="geojson"
              data={geoData || { type: "FeatureCollection", features: [] }}
            >
              <Layer
                id="county-fill"
                type="fill"
                paint={{
                  "fill-color": fillColorExpression,
                  "fill-opacity": ["case", ["boolean", ["feature-state", "hover"], false], 1, 0.85],
                }}
              />
              <Layer
                id="county-outline"
                type="line"
                paint={{ "line-color": "#ffffff", "line-width": 0.5, "line-opacity": 0.3 }}
              />
              <Layer
                id="county-label"
                type="symbol"
                minzoom={5.5}
                layout={{
                  "text-field": ["get", "c"],
                  "text-font": ["Open Sans Semibold", "Arial Unicode MS Bold"],
                  "text-size": 11,
                  "text-anchor": "center",
                  "text-max-width": 6,
                }}
                paint={{ "text-color": "#0f172a", "text-halo-color": "#ffffff", "text-halo-width": 2 }}
              />
            </Source>

            {activePopup && activePopupProps && !isCompactMobile && (
              <Popup
                longitude={activePopup.longitude}
                latitude={activePopup.latitude}
                offset={15}
                closeButton={false}
                closeOnClick={false}
                className="z-50 !rounded-2xl overflow-hidden"
                maxWidth="380px"
              >
                <CountyPopupContent
                  props={activePopupProps}
                  projected={activePopupProjected}
                  effectiveSalary={effectiveSalary}
                  hasValidWages={activePopupHasValidWages}
                  hasValidProjected={activePopupHasValidProjected}
                  level={activePopupLevel}
                  projectedLevel={activePopupProjectedLevel}
                  comparison={activePopupComparison}
                  isEstimatedOnlyMode={isEstimatedOnlyMode}
                />
              </Popup>
            )}
          </Map>
        )}

        {/* Mobile Floating Selected County Result Dock */}
        {status === "ready" && selectedCountyProps && !mapError && (
          <div
            role="region"
            aria-label="Selected county quick result"
            className="sm:hidden absolute inset-x-2.5 bottom-8 z-20 rounded-2xl border border-[var(--border-strong)] bg-white/95 p-3 shadow-[var(--shadow-floating)] backdrop-blur-md"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[var(--foreground)]">
                  {selectedCountyProps.c}, {selectedCountyProps.s}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                  {isEstimatedOnlyMode ? (
                    !selectedHasValidProjected ? (
                      <span className="inline-flex items-center rounded-md border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-slate-700">
                        No estimated data
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-white"
                        style={{ backgroundColor: getSolidTierColor(selectedCountyProjectedLevel) }}
                      >
                        {getWageLevelOdds(selectedCountyProjectedLevel)
                          ? `New Est.: L${selectedCountyProjectedLevel} (${getWageLevelOdds(selectedCountyProjectedLevel)!.estOdds})`
                          : "New Est.: <L1"}
                      </span>
                    )
                  ) : !selectedHasValidWages ? (
                    <span className="inline-flex items-center rounded-md border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-slate-700">
                      No OEWS data
                    </span>
                  ) : (
                    <>
                      <span
                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-white"
                        style={{ backgroundColor: getSolidTierColor(selectedCountyLevel) }}
                      >
                        {getWageLevelOdds(selectedCountyLevel)
                          ? `Now: L${selectedCountyLevel} (${getWageLevelOdds(selectedCountyLevel)!.estOdds})`
                          : "Now: <L1"}
                      </span>
                      {selectedHasValidProjected && effectiveSalary > 0 && (
                        <>
                          <ArrowRight className="h-3 w-3 shrink-0 text-[var(--foreground-muted)]" aria-hidden="true" />
                          <span
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-white"
                            style={{ backgroundColor: getSolidTierColor(selectedCountyProjectedLevel) }}
                          >
                            {getWageLevelOdds(selectedCountyProjectedLevel)
                              ? `New Est.: L${selectedCountyProjectedLevel} (${getWageLevelOdds(selectedCountyProjectedLevel)!.estOdds})`
                              : "New Est.: <L1"}
                          </span>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
              <button
                type="button"
                aria-label="Clear selected county overlay"
                onClick={handleClearCounty}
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
                const projAmount = selectedCountyProjected
                  ? item.level === 1
                    ? selectedCountyProjected.l1
                    : item.level === 2
                      ? selectedCountyProjected.l2
                      : item.level === 3
                        ? selectedCountyProjected.l3
                        : selectedCountyProjected.l4
                  : 0;
                const isQualified = isEstimatedOnlyMode
                  ? selectedCountyProjectedLevel === item.level
                  : selectedCountyLevel === item.level;
                const isProjQualified = selectedCountyProjectedLevel === item.level;
                return (
                  <div
                    key={item.short}
                    className={`rounded-lg border px-1.5 py-1.5 text-center ${
                      isQualified
                        ? item.cardTone
                        : !isEstimatedOnlyMode && isProjQualified
                          ? "border-[var(--brand-primary)]/50 bg-[var(--brand-primary-muted)]/35 text-[var(--foreground)]"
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
                    {isEstimatedOnlyMode ? (
                      <p className="mt-0.5 font-mono text-[10px] font-bold tracking-tight text-[var(--brand-primary)]">
                        {selectedHasValidProjected && projAmount > 0
                          ? `$${Math.round(projAmount / 1000)}k`
                          : "—"}
                      </p>
                    ) : (
                      <>
                        <p className="mt-0.5 font-mono text-[10px] font-bold tracking-tight">
                          {selectedHasValidWages && amount > 0
                            ? `$${Math.round(amount / 1000)}k`
                            : "—"}
                        </p>
                        {selectedHasValidProjected && projAmount > 0 && (
                          <p className="font-mono text-[9px] font-semibold text-[var(--brand-primary)]">
                            Est. ${Math.round(projAmount / 1000)}k
                          </p>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {status === "ready" && (
        <DistributionBar
          wageMapData={wageMapData}
          projectedMapData={hasProjectedDataset ? projectedMapData : {}}
          effectiveSalary={effectiveSalary}
          activeMapMode={activeMapMode}
        />
      )}

      {status === "ready" && (
        <CountyResultCard
          socCode={socCode}
          jobTitle={jobTitle}
          effectiveSalary={effectiveSalary}
          selectedCountyProps={selectedCountyProps}
          selectedCountyProjected={selectedCountyProjected}
          selectedHasValidWages={selectedHasValidWages}
          selectedHasValidProjected={selectedHasValidProjected}
          selectedCountyLevel={selectedCountyLevel}
          selectedCountyProjectedLevel={selectedCountyProjectedLevel}
          selectedCountyNextDelta={selectedCountyNextDelta}
          selectedCountyProjectedNextDelta={selectedCountyProjectedNextDelta}
          selectedCountyComparison={selectedCountyComparison}
          salaryNeededToKeepCurrentLevel={salaryNeededToKeepCurrentLevel}
          isEstimatedOnlyMode={isEstimatedOnlyMode}
          hasProjectedDataset={hasProjectedDataset}
          pinnedFips={pinnedFips}
          maxPinnedCounties={MAX_PINNED_COUNTIES}
          onTogglePinCounty={handleTogglePinCounty}
          onClearCounty={handleClearCounty}
        />
      )}

      {status === "ready" && (
        <CountyCompareTray
          socCode={socCode}
          jobTitle={jobTitle}
          effectiveSalary={effectiveSalary}
          pinnedFips={pinnedFips}
          wageMapData={wageMapData}
          projectedMapData={hasProjectedDataset ? projectedMapData : {}}
          onRemoveFips={(fips) => setPinnedFips(pinnedFips.filter((item) => item !== padFips(fips)))}
          onClearAll={() => setPinnedFips([])}
          onSelectCountyFromTray={(stateCode, fips) => {
            setSelectedCountyFips(padFips(fips), stateCode);
            handleJumpToCounty(fips, true);
          }}
        />
      )}

      {status === "ready" && <MobileLegend isEstimatedOnlyMode={isEstimatedOnlyMode} />}
    </div>
  );
}
