"use client";

import { Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CalendarDays,
  ChevronRight,
  Info,
  Loader2,
  Search,
  SlidersHorizontal,
  TrendingUp,
  X,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { trackEvent } from "@/lib/analytics";
import {
  type EmployerSocOption,
  type ScopedSocOption,
  foldToAsciiUpper,
  getEmployerShardKey,
  getEmployerYearlyTrend,
  resolveMapSocCode,
  scopeEmployerSocOption,
} from "@/lib/soc";
import EmployerTrendChart from "@/components/lca/EmployerTrendChart";
import EmployerRoleRow, { type TitleInsight } from "@/components/lca/EmployerRoleRow";

const LCA_DATA_VERSION = "2026-q3";
const EMPLOYER_URL_KEYS = ["company", "q", "years", "sort", "trend", "trendTitle"] as const;

interface EmployerUrlPayload {
  queryString: string;
  company: string | null;
  q: string | null;
  years: number[] | null;
  sort: SortMode | null;
  trend: boolean | null;
  trendTitle: string | null;
}

function parseYearsParam(raw: string | null): number[] | null {
  if (raw === null) return null;
  const parsed = raw
    .split(",")
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((year) => Number.isFinite(year) && year >= 2000 && year <= 2100);
  return Array.from(new Set(parsed)).sort((a, b) => b - a);
}

/**
 * Isolated leaf client component reading useSearchParams() inside <Suspense fallback={null}>
 * so /employers statically pre-renders cleanly under output: "export".
 */
function EmployersUrlSync({ onSync }: { onSync: (payload: EmployerUrlPayload) => void }) {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();

  useEffect(() => {
    const rawSort = searchParams.get("sort");
    const rawTrend = searchParams.get("trend");
    onSync({
      queryString,
      company: searchParams.get("company"),
      q: searchParams.get("q"),
      years: parseYearsParam(searchParams.get("years")),
      sort: rawSort === "alphabetical" ? "alphabetical" : rawSort === "filings" ? "filings" : null,
      trend: rawTrend === "1" ? true : rawTrend === "0" ? false : null,
      trendTitle: searchParams.get("trendTitle"),
    });
  }, [onSync, queryString, searchParams]);

  return null;
}

interface CompanyMap {
  [company: string]: {
    [title: string]: EmployerSocOption[];
  };
}

type SortMode = "filings" | "alphabetical";

interface LcaSearchProps {
  inputId?: string;
  spotlight?: boolean;
  onSelectSoc?: (soc: string, title: string) => void;
}

export default function LcaSearch({
  inputId = "employer-search-input",
  spotlight = false,
  onSelectSoc,
}: LcaSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const normalizedPathname = pathname.replace(/\.html$/, "").replace(/\/+$/, "") || "/";
  const isEmployersPage = normalizedPathname === "/employers";
  const instanceId = useId();
  const companyListboxId = `${instanceId}-company-results`;

  const [dataCache, setDataCache] = useState<CompanyMap>({});
  const [loadedShards, setLoadedShards] = useState<Set<string>>(new Set());

  const [companySearch, setCompanySearch] = useState("");
  const [isCompanyInputFocused, setIsCompanyInputFocused] = useState(false);
  const [activeCompanyIndex, setActiveCompanyIndex] = useState(-1);
  const [loadingShard, setLoadingShard] = useState<string | null>(null);
  const [companyError, setCompanyError] = useState<string | null>(null);
  const [deepLinkNotice, setDeepLinkNotice] = useState<{
    company: string;
    reason: "not_found" | "error";
  } | null>(null);

  const [selectedCompany, setSelectedCompany] = useState("");
  const [profileIndex, setProfileIndex] = useState<Record<string, { slug: string; name: string; cert: number }> | null>(null);
  const [pendingCompany, setPendingCompany] = useState<string | null>(null);
  const [titleSearch, setTitleSearch] = useState("");
  const [expandedJob, setExpandedJob] = useState<string | null>(null);

  const [sortMode, setSortMode] = useState<SortMode>("filings");
  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  const [showTrend, setShowTrend] = useState(false);
  const [trendJobTitle, setTrendJobTitle] = useState<string>("all");
  const [isTrendDropdownOpen, setIsTrendDropdownOpen] = useState(false);
  const [hoveredTrendYear, setHoveredTrendYear] = useState<number | null>(null);
  const [pinnedTrendYear, setPinnedTrendYear] = useState<number | null>(null);
  const [visibleCount, setVisibleCount] = useState(10);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const trendDropdownRef = useRef<HTMLDivElement>(null);
  const trendDropdownTriggerRef = useRef<HTMLButtonElement>(null);
  const trendChartRef = useRef<HTMLDivElement>(null);
  const companyInputRef = useRef<HTMLInputElement>(null);
  const isTrendDropdownOpenRef = useRef(isTrendDropdownOpen);
  const inFlightShardRef = useRef<{ key: string; controller: AbortController } | null>(null);
  const urlHydratedRef = useRef(false);
  const lastWrittenQueryRef = useRef<string | null>(null);
  const urlSyncTimerRef = useRef<number | null>(null);
  const dataCacheRef = useRef<CompanyMap>({});
  const loadedShardsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    dataCacheRef.current = dataCache;
  }, [dataCache]);

  useEffect(() => {
    loadedShardsRef.current = loadedShards;
  }, [loadedShards]);

  useEffect(() => {
    isTrendDropdownOpenRef.current = isTrendDropdownOpen;
  }, [isTrendDropdownOpen]);

  // Lazy-fetch compact top-1,000 employer profile lookup when a company is selected
  useEffect(() => {
    if (!selectedCompany || profileIndex !== null) return;
    let active = true;
    fetch(`/employer-profiles-index.json?v=${LCA_DATA_VERSION}`)
      .then((res) => (res.ok ? res.json() : {}))
      .then((data: Record<string, { slug: string; name: string; cert: number }>) => {
        if (active && data && typeof data === "object") setProfileIndex(data);
      })
      .catch(() => {
        if (active) setProfileIndex({});
      });
    return () => {
      active = false;
    };
  }, [selectedCompany, profileIndex]);

  const matchedProfile = selectedCompany && profileIndex
    ? profileIndex[selectedCompany] ?? null
    : null;

  const debouncedCompanySearch = useDebounce(companySearch, 200);
  const normalizedCompanySearch = companySearch.trim();

  const currentShard =
    normalizedCompanySearch.length >= 2 ? getEmployerShardKey(normalizedCompanySearch) : null;
  const isSearchingCompanies =
    currentShard !== null &&
    ((loadingShard !== null && loadingShard === currentShard) ||
      (!loadedShards.has(currentShard) && !companyError));
  const isDropdownOpen = isCompanyInputFocused && normalizedCompanySearch.length >= 2;

  useEffect(() => {
    function handleClickOutside(event: PointerEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsCompanyInputFocused(false);
      }
      if (trendDropdownRef.current && !trendDropdownRef.current.contains(event.target as Node)) {
        setIsTrendDropdownOpen(false);
      }
      if (trendChartRef.current && !trendChartRef.current.contains(event.target as Node)) {
        setHoveredTrendYear(null);
        setPinnedTrendYear(null);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (isTrendDropdownOpenRef.current) {
          setIsTrendDropdownOpen(false);
          trendDropdownTriggerRef.current?.focus();
        }
        setHoveredTrendYear(null);
        setPinnedTrendYear(null);
      }
    }
    document.addEventListener("pointerdown", handleClickOutside);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    if (!spotlight) return;
    companyInputRef.current?.focus();
  }, [spotlight]);

  useEffect(() => {
    return () => {
      if (urlSyncTimerRef.current !== null) {
        window.clearTimeout(urlSyncTimerRef.current);
      }
      inFlightShardRef.current?.controller.abort();
      inFlightShardRef.current = null;
    };
  }, []);

  const fetchShard = useCallback((key: string) => {
    if (loadedShardsRef.current.has(key)) return;
    // Keep the existing in-flight request when additional typed characters stay in the same shard
    if (inFlightShardRef.current?.key === key) return;

    inFlightShardRef.current?.controller.abort();
    const abortController = new AbortController();
    inFlightShardRef.current = { key, controller: abortController };

    let settled = false;
    const startTimer = setTimeout(() => {
      if (settled) return;
      setLoadingShard(key);
      setCompanyError(null);
    }, 0);

    fetch(`/db/${key}.json?v=${LCA_DATA_VERSION}`, { signal: abortController.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load employer data");
        return res.json();
      })
      .then((json: CompanyMap) => {
        setDataCache((prev) => ({ ...prev, ...json }));
        setLoadedShards((prev) => {
          const next = new Set(prev);
          next.add(key);
          return next;
        });
      })
      .catch((error) => {
        if (error?.name === "AbortError") return;
        setCompanyError("Could not load employer data right now. Please try again.");
      })
      .finally(() => {
        settled = true;
        clearTimeout(startTimer);
        if (inFlightShardRef.current?.controller === abortController) {
          inFlightShardRef.current = null;
        }
        setLoadingShard((prev) => (prev === key ? null : prev));
      });
  }, []);

  useEffect(() => {
    const query = debouncedCompanySearch.trim();
    if (query.length < 2) {
      inFlightShardRef.current?.controller.abort();
      inFlightShardRef.current = null;
      const clearTimer = setTimeout(() => {
        setCompanyError(null);
        setLoadingShard(null);
      }, 0);
      return () => clearTimeout(clearTimer);
    }

    fetchShard(getEmployerShardKey(query));
  }, [debouncedCompanySearch, fetchShard]);

  // Hydrate /employers URL state on initial load and browser back/forward
  const handleUrlSync = useCallback(
    (payload: EmployerUrlPayload) => {
      if (!isEmployersPage) return;
      const isInitial = !urlHydratedRef.current;
      urlHydratedRef.current = true;
      if (!isInitial && payload.queryString === lastWrittenQueryRef.current) return;
      lastWrittenQueryRef.current = payload.queryString;
      if (isInitial && !payload.queryString) return;

      if (urlSyncTimerRef.current !== null) {
        window.clearTimeout(urlSyncTimerRef.current);
      }

      urlSyncTimerRef.current = window.setTimeout(() => {
        urlSyncTimerRef.current = null;
        if (payload.q !== null) setTitleSearch(payload.q);
        else if (!isInitial) setTitleSearch("");

        if (payload.years !== null) setSelectedYears(payload.years);
        else if (!isInitial) setSelectedYears([]);

        if (payload.sort !== null) setSortMode(payload.sort);
        else if (!isInitial) setSortMode("filings");

        if (payload.trend !== null) setShowTrend(payload.trend);
        else if (!isInitial) setShowTrend(false);

        if (payload.trendTitle !== null) setTrendJobTitle(payload.trendTitle);
        else if (!isInitial) setTrendJobTitle("all");

        const rawCompany = payload.company?.trim() ?? "";
        if (!isInitial) {
          setExpandedJob(null);
          setHoveredTrendYear(null);
          setPinnedTrendYear(null);
          setIsTrendDropdownOpen(false);
        }
        if (!rawCompany) {
          setPendingCompany(null);
          setDeepLinkNotice(null);
          if (!isInitial) setSelectedCompany("");
          return;
        }

        if (rawCompany.length < 2) {
          setPendingCompany(null);
          setCompanySearch(rawCompany);
          setDeepLinkNotice({ company: rawCompany, reason: "not_found" });
          return;
        }

        const shardKey = getEmployerShardKey(rawCompany);
        const cache = dataCacheRef.current;
        if (cache[rawCompany]) {
          setSelectedCompany(rawCompany);
          setPendingCompany(null);
          setDeepLinkNotice(null);
          return;
        }

        const folded = foldToAsciiUpper(rawCompany);
        const matched = Object.keys(cache).find((name) => foldToAsciiUpper(name) === folded);
        if (matched) {
          setSelectedCompany(matched);
          setPendingCompany(null);
          setDeepLinkNotice(null);
          return;
        }

        if (loadedShardsRef.current.has(shardKey)) {
          setPendingCompany(null);
          setCompanySearch(rawCompany);
          setDeepLinkNotice({ company: rawCompany, reason: "not_found" });
          setIsCompanyInputFocused(true);
          return;
        }

        setDeepLinkNotice(null);
        setPendingCompany(rawCompany);
        fetchShard(shardKey);
      }, 0);
    },
    [fetchShard, isEmployersPage]
  );

  // Resolve a deep-linked company once its shard loads (or fails)
  useEffect(() => {
    if (!pendingCompany) return;
    const shardKey = getEmployerShardKey(pendingCompany);
    const cache = dataCache[pendingCompany];
    if (cache) {
      const timer = setTimeout(() => {
        setSelectedCompany(pendingCompany);
        setPendingCompany(null);
        setDeepLinkNotice(null);
      }, 0);
      return () => clearTimeout(timer);
    }

    const folded = foldToAsciiUpper(pendingCompany);
    const matched = Object.keys(dataCache).find((name) => foldToAsciiUpper(name) === folded);
    if (matched) {
      const timer = setTimeout(() => {
        setSelectedCompany(matched);
        setPendingCompany(null);
        setDeepLinkNotice(null);
      }, 0);
      return () => clearTimeout(timer);
    }

    if (loadedShards.has(shardKey) || companyError) {
      const reason = companyError ? "error" : "not_found";
      const timer = setTimeout(() => {
        setCompanySearch(pendingCompany);
        setDeepLinkNotice({ company: pendingCompany, reason });
        if (pendingCompany.length >= 2) {
          setIsCompanyInputFocused(true);
        }
        setPendingCompany(null);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [companyError, dataCache, loadedShards, pendingCompany]);

  // Write /employers state back to URL query parameters without polluting /
  useEffect(() => {
    if (!isEmployersPage || !urlHydratedRef.current) return;
    if (pendingCompany) return;

    const currentSearch = window.location.search.replace(/^\?/, "");
    const params = new URLSearchParams(currentSearch);

    if (selectedCompany) {
      params.set("company", selectedCompany);
      if (titleSearch.trim()) params.set("q", titleSearch.trim());
      else params.delete("q");
      if (selectedYears.length > 0) params.set("years", [...selectedYears].sort((a, b) => b - a).join(","));
      else params.delete("years");
      if (sortMode !== "filings") params.set("sort", sortMode);
      else params.delete("sort");
      if (showTrend) {
        params.set("trend", "1");
        if (trendJobTitle !== "all") params.set("trendTitle", trendJobTitle);
        else params.delete("trendTitle");
      } else {
        params.delete("trend");
        params.delete("trendTitle");
      }
    } else {
      for (const key of EMPLOYER_URL_KEYS) params.delete(key);
    }

    const nextQuery = params.toString();
    if (nextQuery !== currentSearch) {
      lastWrittenQueryRef.current = nextQuery;
      const hash = window.location.hash || "";
      const nextUrl = nextQuery ? `${pathname}?${nextQuery}${hash}` : `${pathname}${hash}`;
      window.history.replaceState(window.history.state, "", nextUrl);
    }
  }, [isEmployersPage, pathname, pendingCompany, selectedCompany, selectedYears, showTrend, sortMode, titleSearch, trendJobTitle]);

  useEffect(() => {
    const resetTimer = setTimeout(() => setActiveCompanyIndex(-1), 0);
    return () => clearTimeout(resetTimer);
  }, [normalizedCompanySearch]);

  const filteredCompanies = useMemo(() => {
    if (!normalizedCompanySearch || normalizedCompanySearch.length < 2) return [];

    const searchFolded = foldToAsciiUpper(normalizedCompanySearch);

    return Object.keys(dataCache)
      .filter((company) => foldToAsciiUpper(company).includes(searchFolded))
      .map((companyName) => {
        const totalFilings = Object.values(dataCache[companyName]).reduce(
          (acc, titleOptions) => acc + titleOptions.reduce((sum, option) => sum + option.n, 0),
          0
        );
        return { name: companyName, filings: totalFilings };
      })
      .sort((a, b) => b.filings - a.filings)
      .slice(0, 8);
  }, [dataCache, normalizedCompanySearch]);

  const availableYears = useMemo(() => {
    if (!selectedCompany || !dataCache[selectedCompany]) return [];
    const years = new Set<number>();
    for (const options of Object.values(dataCache[selectedCompany])) {
      for (const option of options) {
        for (const year of option.y) {
          if (Number.isFinite(year)) years.add(year);
        }
      }
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [selectedCompany, dataCache]);

  const allMatchingTitles = useMemo(() => {
    if (!selectedCompany || !dataCache[selectedCompany]) return [];

    const companyData = dataCache[selectedCompany];
    const mapped: TitleInsight[] = [];

    for (const [title, rawOptions] of Object.entries(companyData)) {
      const options = rawOptions
        .map((option) => scopeEmployerSocOption(option, selectedYears))
        .filter((option): option is ScopedSocOption => option !== null)
        .sort((a, b) => b.scopedFilings - a.scopedFilings);

      if (options.length === 0) continue;

      const totalFilings = options.reduce((sum, option) => sum + option.scopedFilings, 0);
      const primaryOption = options[0];
      mapped.push({ title, options, totalFilings, primaryOption });
    }

    return mapped;
  }, [selectedCompany, dataCache, selectedYears]);

  const companyStats = useMemo(() => {
    if (!selectedCompany || !dataCache[selectedCompany]) return null;

    let totalFilings = 0;
    let minYear = Infinity;
    let maxYear = -Infinity;

    for (const titleInsight of allMatchingTitles) {
      totalFilings += titleInsight.totalFilings;
      for (const option of titleInsight.options) {
        for (const year of option.scopedYears) {
          minYear = Math.min(minYear, year);
          maxYear = Math.max(maxYear, year);
        }
      }
    }

    const sortedSelected = [...selectedYears].sort((a, b) => a - b);
    const coverageYears =
      sortedSelected.length > 0
        ? sortedSelected.join(", ")
        : Number.isFinite(minYear) && Number.isFinite(maxYear)
          ? `${minYear}–${maxYear}`
          : "2022–2026";

    return {
      totalFilings,
      uniqueRoles: allMatchingTitles.length,
      coverageYears,
    };
  }, [selectedCompany, dataCache, allMatchingTitles, selectedYears]);

  const preparedTitles = useMemo(() => {
    const foldedQuery = foldToAsciiUpper(titleSearch);
    const filtered = foldedQuery
      ? allMatchingTitles.filter((item) => foldToAsciiUpper(item.title).includes(foldedQuery))
      : allMatchingTitles;

    return [...filtered].sort((a, b) => {
      if (sortMode === "alphabetical") return a.title.localeCompare(b.title);
      return b.totalFilings - a.totalFilings;
    });
  }, [allMatchingTitles, titleSearch, sortMode]);

  const visibleTitles = preparedTitles.slice(0, visibleCount);
  const hasMoreTitles = preparedTitles.length > visibleCount;

  useEffect(() => {
    const resetTimer = setTimeout(() => setVisibleCount(10), 0);
    return () => clearTimeout(resetTimer);
  }, [selectedCompany, titleSearch, sortMode, selectedYears]);

  const toggleYear = (year: number) => {
    setSelectedYears((prev) => {
      const next = prev.includes(year) ? prev.filter((y) => y !== year) : [...prev, year];
      return next.sort((a, b) => b - a);
    });
  };

  const trendTitleOptions = useMemo(() => {
    if (!selectedCompany || !dataCache[selectedCompany]) return [];
    return Object.entries(dataCache[selectedCompany])
      .map(([title, options]) => ({
        title,
        total: options.reduce((sum, option) => sum + option.n, 0),
      }))
      .sort((a, b) => b.total - a.total || a.title.localeCompare(b.title));
  }, [selectedCompany, dataCache]);

  const trendSeries = useMemo(() => {
    if (!selectedCompany || !dataCache[selectedCompany] || availableYears.length === 0) return [];
    return getEmployerYearlyTrend(dataCache[selectedCompany], availableYears, trendJobTitle);
  }, [selectedCompany, dataCache, availableYears, trendJobTitle]);

  const companyAllYearsTotal = useMemo(
    () => trendTitleOptions.reduce((sum, item) => sum + item.total, 0),
    [trendTitleOptions]
  );

  const resetTrendState = () => {
    setShowTrend(false);
    setTrendJobTitle("all");
    setIsTrendDropdownOpen(false);
    setHoveredTrendYear(null);
    setPinnedTrendYear(null);
  };

  const openCompany = (companyName: string) => {
    setSelectedCompany(companyName);
    setPendingCompany(null);
    setDeepLinkNotice(null);
    setExpandedJob(null);
    setTitleSearch("");
    setSortMode("filings");
    setSelectedYears([]);
    resetTrendState();
    setCompanySearch("");
    setIsCompanyInputFocused(false);
  };

  const closeCompany = () => {
    setSelectedCompany("");
    setPendingCompany(null);
    setDeepLinkNotice(null);
    setTitleSearch("");
    setSortMode("filings");
    setSelectedYears([]);
    resetTrendState();
    setExpandedJob(null);
  };

  const clearCompanySearch = () => {
    setCompanySearch("");
    setCompanyError(null);
    setDeepLinkNotice(null);
  };

  const handleCompanyKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isDropdownOpen || filteredCompanies.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveCompanyIndex((current) => (current + 1) % filteredCompanies.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveCompanyIndex((current) => (current <= 0 ? filteredCompanies.length - 1 : current - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target =
        activeCompanyIndex >= 0 ? filteredCompanies[activeCompanyIndex] : filteredCompanies[0];
      if (target) openCompany(target.name);
    } else if (event.key === "Escape") {
      setIsCompanyInputFocused(false);
    }
  };

  const goToWageMap = (option: EmployerSocOption) => {
    const resolved = resolveMapSocCode(option.s);
    const soc = resolved.mapCode;
    trackEvent("employer_to_map_jump", {
      soc_code: soc,
      from_route: window.location.pathname,
    });

    if (onSelectSoc && window.location.pathname === "/") {
      onSelectSoc(soc, option.t);
      requestAnimationFrame(() => {
        document.getElementById("wage-map-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      return;
    }

    onSelectSoc?.(soc, option.t);
    const params = new URLSearchParams(window.location.search);
    for (const key of EMPLOYER_URL_KEYS) params.delete(key);
    params.set("soc", soc);
    params.set("title", option.t);
    router.push(`/?${params.toString()}#wage-map-section`);
  };

  const activeYearsLabel = [...selectedYears].sort((a, b) => b - a).join(", ");

  return (
    <section className="w-full" aria-label="Employer LCA research">
      {isEmployersPage && (
        <Suspense fallback={null}>
          <EmployersUrlSync onSync={handleUrlSync} />
        </Suspense>
      )}
      {pendingCompany && !selectedCompany ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2.5 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-bg-main)] px-4 py-10 text-sm font-medium text-[var(--color-text-muted)]"
        >
          <Loader2 className="h-4 w-4 animate-spin text-[var(--color-brand-primary)]" aria-hidden="true" />
          Loading filings for <span className="font-bold text-[var(--color-text-primary)]">{pendingCompany}</span>...
        </div>
      ) : !selectedCompany ? (
        <div className="space-y-4">
          <div className="relative group" ref={searchContainerRef} role="search">
            <label htmlFor={inputId} className="mb-2 block text-sm font-bold text-[var(--color-text-primary)]">
              Company name
            </label>
            <div
              className={`relative flex items-center overflow-hidden rounded-[var(--radius-control)] border bg-[var(--color-bg-surface)] transition-all duration-200 shadow-[var(--shadow-xs)] ${
                spotlight
                  ? "border-[var(--color-border-focus)] ring-4 ring-[var(--color-focus-ring)]"
                  : "border-[var(--color-border)] hover:border-[var(--color-border-strong)] focus-within:border-[var(--color-border-focus)] focus-within:ring-4 focus-within:ring-[var(--color-focus-ring)]"
              }`}
            >
              <div className="ml-3.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-brand-primary-muted)]">
                {isSearchingCompanies ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--color-brand-primary)]" aria-hidden="true" />
                ) : (
                  <Search className="h-4 w-4 text-[var(--color-brand-primary)]" aria-hidden="true" />
                )}
              </div>

              <input
                id={inputId}
                ref={companyInputRef}
                type="text"
                role="combobox"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                aria-expanded={isDropdownOpen}
                aria-controls={companyListboxId}
                aria-autocomplete="list"
                aria-busy={isSearchingCompanies}
                aria-activedescendant={
                  activeCompanyIndex >= 0 ? `${instanceId}-company-option-${activeCompanyIndex}` : undefined
                }
                aria-describedby={`${inputId}-name-note`}
                value={companySearch}
                onChange={(e) => {
                  setCompanySearch(e.target.value);
                  if (deepLinkNotice) setDeepLinkNotice(null);
                }}
                onFocus={() => setIsCompanyInputFocused(true)}
                onKeyDown={handleCompanyKeyDown}
                placeholder="Type your company name (e.g. Google, Deloitte, Microsoft)"
                className="min-h-[52px] w-full border-0 bg-transparent px-3 py-2.5 text-base sm:text-sm font-medium text-[var(--color-text-primary)] outline-none focus:outline-none focus:ring-0 focus-visible:outline-none placeholder:text-text-muted placeholder:font-normal"
              />

              {companySearch && (
                <button
                  type="button"
                  onClick={() => {
                    clearCompanySearch();
                    companyInputRef.current?.focus();
                  }}
                  className="mr-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-text-primary)]"
                  aria-label="Clear employer search"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <AnimatePresence>
              {isDropdownOpen && (
                <motion.ul
                  initial={{ opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.15 } }}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  id={companyListboxId}
                  role="listbox"
                  className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[min(360px,38dvh)] overflow-y-auto overscroll-contain rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-1.5 shadow-[var(--shadow-floating)]"
                >
                  {isSearchingCompanies && (
                    <li className="flex items-center gap-2 px-4 py-5 text-sm font-medium text-[var(--color-text-muted)]" role="status">
                      <Loader2 className="h-4 w-4 animate-spin text-[var(--color-brand-primary)]" aria-hidden="true" />
                      Loading employer records...
                    </li>
                  )}
                  {filteredCompanies.length > 0 && !isSearchingCompanies && (
                    <li role="presentation" className="px-3 pb-1.5 pt-2 text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                      Matching employers
                    </li>
                  )}
                  {filteredCompanies.map((company, index) => (
                    <li key={company.name} role="none">
                      <button
                        type="button"
                        id={`${instanceId}-company-option-${index}`}
                        role="option"
                        aria-selected={activeCompanyIndex === index}
                        onClick={() => openCompany(company.name)}
                        className={`group flex w-full items-center justify-between gap-3 rounded-[var(--radius-md)] px-4 py-3 text-left transition-all duration-200 ${activeCompanyIndex === index ? "bg-[var(--color-brand-primary-muted)]" : "hover:bg-[var(--color-bg-subtle)]"}`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Building2 className="h-5 w-5 shrink-0 text-[var(--color-text-muted)] transition-colors group-hover:text-[var(--color-brand-primary)]" aria-hidden="true" />
                          <div className="min-w-0">
                            <span className="block truncate text-sm sm:text-base font-bold text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-brand-primary-hover)]">
                              {company.name}
                            </span>
                            <span className="text-xs font-medium text-[var(--color-text-muted-strong)] tabular-nums">
                              {company.filings.toLocaleString()} certified filings
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-[var(--color-brand-primary)]" aria-hidden="true" />
                      </button>
                    </li>
                  ))}

                  {filteredCompanies.length === 0 && normalizedCompanySearch.length >= 2 && !isSearchingCompanies && (
                    <li role="presentation" className="px-4 py-6 text-center text-sm font-medium text-[var(--color-text-muted)]">
                      {companyError ?? "No company matches found. Try a legal entity, parent, or former company name."}
                    </li>
                  )}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>

          {deepLinkNotice && (
            <div
              role={deepLinkNotice.reason === "error" ? "alert" : "status"}
              className={`alert px-3.5 py-2.5 text-xs leading-relaxed ${
                deepLinkNotice.reason === "error" ? "alert-error" : "alert-warning"
              }`}
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                {deepLinkNotice.reason === "error" ? (
                  <>
                    Could not load employer records for{" "}
                    <strong className="font-semibold">&ldquo;{deepLinkNotice.company}&rdquo;</strong>{" "}
                    right now. Please try again.
                  </>
                ) : (
                  <>
                    No exact employer match found for{" "}
                    <strong className="font-semibold">&ldquo;{deepLinkNotice.company}&rdquo;</strong>.
                    Try a shorter legal entity, parent, or former company name.
                  </>
                )}
              </p>
            </div>
          )}

          <div
            id={`${inputId}-name-note`}
            className="alert alert-warning px-3.5 py-2.5 text-xs leading-relaxed"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              <strong className="font-semibold">Tip:</strong> Employers may file under a legal entity, parent company, subsidiary, or former name (for example, <em>Facebook</em> vs. <em>Meta Platforms</em>, or <em>Square</em> vs. <em>Block</em>).
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 border-b border-[var(--color-border)] pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <button
                type="button"
                onClick={closeCompany}
                className="group mb-2 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--color-brand-primary)] transition-colors hover:text-[var(--color-brand-primary-hover)]"
              >
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
                Change company
              </button>
              <h2 className="truncate text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">{selectedCompany}</h2>
              <p className="mt-1 text-xs font-medium text-[var(--color-text-muted)] sm:text-sm tabular-nums">
                {companyStats?.totalFilings.toLocaleString()} certified filings &middot; {companyStats?.uniqueRoles.toLocaleString()} job titles &middot; FY {companyStats?.coverageYears}
              </p>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <div className="flex flex-wrap items-center gap-2">
                {matchedProfile && (
                  <Link
                    href={`/employers/${matchedProfile.slug}`}
                    prefetch={false}
                    className="btn-primary btn-sm whitespace-nowrap"
                  >
                    Wage Intelligence Profile
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
                <button
                  type="button"
                  aria-expanded={showTrend}
                  aria-controls="historical-filing-trend-panel"
                  onClick={() => setShowTrend((prev) => !prev)}
                  className={showTrend ? "btn-primary btn-sm" : "btn-secondary btn-sm"}
                >
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                  Historical Filing Trend
                </button>
              </div>
              <p className="text-xs font-medium text-[var(--color-text-muted)]">
                Select your job title below to see its historical SOC code.
              </p>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {showTrend && (
              <EmployerTrendChart
                trendSeries={trendSeries}
                trendTitleOptions={trendTitleOptions}
                trendJobTitle={trendJobTitle}
                onChangeTrendJobTitle={setTrendJobTitle}
                companyAllYearsTotal={companyAllYearsTotal}
                hoveredTrendYear={hoveredTrendYear}
                pinnedTrendYear={pinnedTrendYear}
                onHoverTrendYear={setHoveredTrendYear}
                onTogglePinTrendYear={(year) => {
                  setPinnedTrendYear((curr) => (curr === year ? null : year));
                  setHoveredTrendYear(null);
                }}
                onClearTrendFocus={() => {
                  setHoveredTrendYear(null);
                  setPinnedTrendYear(null);
                }}
                dropdownOpen={isTrendDropdownOpen}
                onToggleDropdown={setIsTrendDropdownOpen}
                dropdownRef={trendDropdownRef}
                dropdownTriggerRef={trendDropdownTriggerRef}
                chartRef={trendChartRef}
                isYearFiltered={selectedYears.length > 0}
              />
            )}
          </AnimatePresence>

          {/* Job Title Search & Sort */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" aria-label="Employer role filters">
            <label className="relative group block">
              <span className="sr-only">Filter by your job title</span>
              <div className="relative flex items-center overflow-hidden rounded-[var(--radius-control)] border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] transition-all duration-200 focus-within:border-[var(--color-border-focus)] focus-within:ring-4 focus-within:ring-[var(--color-focus-ring)]">
                <Search className="ml-3.5 h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-colors group-focus-within:text-[var(--color-brand-primary)]" aria-hidden="true" />
                <input
                  type="text"
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  value={titleSearch}
                  onChange={(e) => setTitleSearch(e.target.value)}
                  placeholder="Search your job title (e.g. Software Engineer, Data Scientist)"
                  className="min-h-11 w-full border-0 bg-transparent px-3 py-2.5 text-base sm:text-sm font-medium text-[var(--color-text-primary)] outline-none focus:outline-none focus:ring-0 focus-visible:outline-none placeholder:text-text-muted placeholder:font-normal"
                />
                {titleSearch && (
                  <button
                    type="button"
                    onClick={() => setTitleSearch("")}
                    className="mr-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-text-primary)]"
                    aria-label="Clear job title filter"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </label>

            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <span className="text-xs font-semibold text-[var(--color-text-muted)] tabular-nums" aria-live="polite">
                {preparedTitles.length.toLocaleString()} title{preparedTitles.length !== 1 ? "s" : ""}
              </span>
              <div className="relative flex items-center">
                <SlidersHorizontal className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--color-text-muted)]" aria-hidden="true" />
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="select-field w-auto pl-9 text-base sm:text-sm font-semibold"
                  aria-label="Sort titles"
                >
                  <option value="filings">Most filings</option>
                  <option value="alphabetical">A–Z</option>
                </select>
              </div>
            </div>
          </div>

          {/* Multi-Year Checkbox Slicer */}
          {availableYears.length > 0 && (
            <fieldset className="flex flex-wrap items-center gap-2 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-main)] px-3.5 py-2.5">
              <legend className="sr-only">Filter by filing years</legend>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-text-secondary)] mr-1">
                <CalendarDays className="h-3.5 w-3.5 text-[var(--color-brand-primary)]" aria-hidden="true" />
                Filing years:
              </span>

              {availableYears.map((year) => {
                const isChecked = selectedYears.includes(year);
                return (
                  <label
                    key={year}
                    className={`inline-flex min-h-[44px] sm:min-h-[32px] cursor-pointer select-none items-center gap-1.5 rounded-[var(--radius-md)] border px-3 py-1.5 sm:px-2.5 sm:py-1 text-xs font-semibold tabular-nums transition-colors ${
                      isChecked
                        ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary-muted)] text-[var(--color-brand-primary-hover)]"
                        : "border-[var(--color-border)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-subtle)]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleYear(year)}
                      className="h-4 w-4 sm:h-3.5 sm:w-3.5 rounded accent-[var(--color-brand-primary)]"
                    />
                    <span>{year}</span>
                  </label>
                );
              })}

              {selectedYears.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedYears([])}
                  className="ml-auto inline-flex min-h-[44px] sm:min-h-[32px] items-center px-2 sm:px-1 text-xs font-bold text-[var(--color-brand-primary)] hover:underline"
                >
                  All years
                </button>
              )}
            </fieldset>
          )}

          {selectedYears.length > 0 && (
            <p className="text-xs font-medium text-[var(--color-text-muted)]">
              Showing filings strictly from <span className="font-bold text-[var(--color-text-primary)] tabular-nums">FY {activeYearsLabel}</span>.
            </p>
          )}

          <div className="overflow-hidden rounded-[var(--radius-surface)] border border-[var(--color-border)] bg-[var(--color-bg-surface)]" aria-live="polite">
            <div className="hidden grid-cols-[minmax(0,1fr)_140px_130px_32px] gap-4 table-header-row px-4 py-2.5 md:grid">
              <span>Job title</span>
              <span>Primary SOC</span>
              <span>Filings</span>
              <span className="sr-only">Expand</span>
            </div>

            {visibleTitles.map((item) => (
              <EmployerRoleRow
                key={item.title}
                item={item}
                isExpanded={expandedJob === item.title}
                onToggleExpand={() => setExpandedJob(expandedJob === item.title ? null : item.title)}
                onOpenWageMap={goToWageMap}
              />
            ))}

            {preparedTitles.length === 0 && (
              <div className="px-4 py-10 text-center">
                <Search className="mx-auto h-8 w-8 text-[var(--color-border-strong)]" aria-hidden="true" />
                <p className="mt-2.5 text-sm font-bold text-[var(--color-text-primary)]">No matching job titles</p>
                <p className="mx-auto mt-1 max-w-sm text-xs font-medium leading-5 text-[var(--color-text-muted)]">
                  {titleSearch
                    ? `Nothing matched "${titleSearch}"${selectedYears.length > 0 ? ` in FY ${activeYearsLabel}` : ""}.`
                    : `No filings matched FY ${activeYearsLabel}.`}
                </p>
                {(titleSearch || selectedYears.length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setTitleSearch("");
                      setSelectedYears([]);
                    }}
                    className="btn-secondary btn-sm mt-4"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            )}
          </div>

          {hasMoreTitles && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 10)}
                className="btn-secondary rounded-full px-7"
              >
                Show more titles
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
