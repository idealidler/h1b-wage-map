"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Info,
  Loader2,
  Search,
  SlidersHorizontal,
  TrendingUp,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useDebounce } from "@/lib/hooks/useDebounce";
import {
  type EmployerSocOption,
  type ScopedSocOption,
  formatSocCode,
  getEmployerShardKey,
  getEmployerYearlyTrend,
  scopeEmployerSocOption,
} from "@/lib/soc";

interface CompanyMap {
  [company: string]: {
    [title: string]: EmployerSocOption[];
  };
}

interface TitleInsight {
  title: string;
  options: ScopedSocOption[];
  totalFilings: number;
  primaryOption: ScopedSocOption;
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

  const [dataCache, setDataCache] = useState<CompanyMap>({});
  const [loadedShards, setLoadedShards] = useState<Set<string>>(new Set());

  const [companySearch, setCompanySearch] = useState("");
  const [isCompanyInputFocused, setIsCompanyInputFocused] = useState(false);
  const [activeCompanyIndex, setActiveCompanyIndex] = useState(-1);
  const [loadingShard, setLoadingShard] = useState<string | null>(null);
  const [companyError, setCompanyError] = useState<string | null>(null);

  const [selectedCompany, setSelectedCompany] = useState("");
  const [titleSearch, setTitleSearch] = useState("");
  const [expandedJob, setExpandedJob] = useState<string | null>(null);

  const [sortMode, setSortMode] = useState<SortMode>("filings");
  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  const [showTrend, setShowTrend] = useState(false);
  const [trendJobTitle, setTrendJobTitle] = useState<string>("all");
  const [isTrendDropdownOpen, setIsTrendDropdownOpen] = useState(false);
  const [trendTitleQuery, setTrendTitleQuery] = useState("");
  const [hoveredTrendYear, setHoveredTrendYear] = useState<number | null>(null);
  const [pinnedTrendYear, setPinnedTrendYear] = useState<number | null>(null);
  const [visibleCount, setVisibleCount] = useState(10);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const trendDropdownRef = useRef<HTMLDivElement>(null);
  const trendChartRef = useRef<HTMLDivElement>(null);
  const companyInputRef = useRef<HTMLInputElement>(null);
  const companyListboxId = "company-search-results";

  const debouncedCompanySearch = useDebounce(companySearch, 200);
  const normalizedCompanySearch = companySearch.trim();

  const currentShard =
    normalizedCompanySearch.length >= 2 ? getEmployerShardKey(normalizedCompanySearch) : null;
  const isSearchingCompanies = loadingShard !== null && loadingShard === currentShard;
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
        setIsTrendDropdownOpen(false);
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
    const query = debouncedCompanySearch.trim();
    if (query.length < 2) {
      const clearTimer = setTimeout(() => {
        setCompanyError(null);
        setLoadingShard(null);
      }, 0);
      return () => clearTimeout(clearTimer);
    }

    const key = getEmployerShardKey(query);
    if (loadedShards.has(key)) return;

    const startTimer = setTimeout(() => {
      setLoadingShard(key);
      setCompanyError(null);
    }, 0);

    const abortController = new AbortController();

    fetch(`/db/${key}.json?v=2026-q3`, { signal: abortController.signal })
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
        setLoadingShard((prev) => (prev === key ? null : prev));
      });

    return () => {
      clearTimeout(startTimer);
      abortController.abort();
    };
  }, [debouncedCompanySearch, loadedShards]);

  useEffect(() => {
    const resetTimer = setTimeout(() => setActiveCompanyIndex(-1), 0);
    return () => clearTimeout(resetTimer);
  }, [normalizedCompanySearch]);

  const filteredCompanies = useMemo(() => {
    if (!normalizedCompanySearch || normalizedCompanySearch.length < 2) return [];

    const searchUpper = normalizedCompanySearch.toUpperCase();

    return Object.keys(dataCache)
      .filter((company) => company.includes(searchUpper))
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
    const upperQuery = titleSearch.trim().toUpperCase();
    const filtered = allMatchingTitles.filter((item) => item.title.includes(upperQuery));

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

  const filteredTrendTitleOptions = useMemo(() => {
    const query = trendTitleQuery.trim().toUpperCase();
    const matches = query
      ? trendTitleOptions.filter((item) => item.title.includes(query))
      : trendTitleOptions;
    return matches.slice(0, 40);
  }, [trendTitleOptions, trendTitleQuery]);

  const trendSeries = useMemo(() => {
    if (!selectedCompany || !dataCache[selectedCompany] || availableYears.length === 0) return [];
    return getEmployerYearlyTrend(dataCache[selectedCompany], availableYears, trendJobTitle);
  }, [selectedCompany, dataCache, availableYears, trendJobTitle]);

  const trendTotal = useMemo(
    () => trendSeries.reduce((sum, point) => sum + point.filings, 0),
    [trendSeries]
  );

  const companyAllYearsTotal = useMemo(
    () => trendTitleOptions.reduce((sum, item) => sum + item.total, 0),
    [trendTitleOptions]
  );

  const trendMax = useMemo(
    () => Math.max(1, ...trendSeries.map((point) => point.filings)),
    [trendSeries]
  );

  const openCompany = (companyName: string) => {
    setSelectedCompany(companyName);
    setExpandedJob(null);
    setTitleSearch("");
    setSelectedYears([]);
    setShowTrend(false);
    setTrendJobTitle("all");
    setIsTrendDropdownOpen(false);
    setTrendTitleQuery("");
    setHoveredTrendYear(null);
    setCompanySearch("");
    setIsCompanyInputFocused(false);
  };

  const clearCompanySearch = () => {
    setCompanySearch("");
    setCompanyError(null);
  };

  const handleCompanyKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isDropdownOpen || filteredCompanies.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveCompanyIndex((current) => (current + 1) % filteredCompanies.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveCompanyIndex((current) => (current <= 0 ? filteredCompanies.length - 1 : current - 1));
    } else if (event.key === "Enter" && activeCompanyIndex >= 0) {
      event.preventDefault();
      openCompany(filteredCompanies[activeCompanyIndex].name);
    } else if (event.key === "Escape") {
      setIsCompanyInputFocused(false);
    }
  };

  const goToWageMap = (option: EmployerSocOption) => {
    const soc = formatSocCode(option.s);
    onSelectSoc?.(soc, option.t);

    const params = new URLSearchParams(window.location.search);
    params.set("soc", soc);
    params.set("title", option.t);

    if (window.location.pathname !== "/") {
      router.push(`/?${params.toString()}#wage-map-section`);
      return;
    }

    router.push(`/?${params.toString()}`, { scroll: false });
    requestAnimationFrame(() => {
      document.getElementById("wage-map-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const activeYearsLabel = [...selectedYears].sort((a, b) => b - a).join(", ");

  return (
    <section className="w-full" aria-label="Employer LCA research">
      {!selectedCompany ? (
        <div className="space-y-4">
          <div className="relative group" ref={searchContainerRef} role="search">
            <label htmlFor={inputId} className="mb-2 block text-sm font-bold text-[var(--foreground)]">
              Company name
            </label>
            <div
              className={`relative flex items-center overflow-hidden rounded-[var(--radius-control)] border bg-white transition-all duration-300 shadow-[var(--shadow-surface)] ${
                spotlight
                  ? "border-[var(--brand-primary)] ring-4 ring-[var(--ring-subtle)]"
                  : "border-[var(--border-subtle)] focus-within:border-[var(--brand-primary)] focus-within:ring-4 focus-within:ring-[var(--ring-subtle)]"
              }`}
            >
              <div className="ml-4 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary-muted)]">
                {isSearchingCompanies ? (
                  <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-primary)]" aria-hidden="true" />
                ) : (
                  <Search className="h-5 w-5 text-[var(--brand-primary)]" aria-hidden="true" />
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
                aria-activedescendant={activeCompanyIndex >= 0 ? `company-option-${activeCompanyIndex}` : undefined}
                aria-describedby={`${inputId}-name-note`}
                value={companySearch}
                onChange={(e) => setCompanySearch(e.target.value)}
                onFocus={() => setIsCompanyInputFocused(true)}
                onKeyDown={handleCompanyKeyDown}
                placeholder="Type your company name (e.g. Google, Deloitte, Microsoft...)"
                className="min-h-[60px] w-full border-0 bg-transparent px-3 py-3.5 text-base font-semibold text-[var(--foreground)] outline-none focus:outline-none focus:ring-0 focus-visible:outline-none placeholder:text-slate-400 placeholder:font-medium"
              />

              {companySearch && (
                <button
                  type="button"
                  onClick={() => {
                    clearCompanySearch();
                    companyInputRef.current?.focus();
                  }}
                  className="mr-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--foreground-muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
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
                  className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[min(360px,38dvh)] overflow-y-auto overscroll-contain rounded-2xl border border-[var(--border-subtle)] bg-white/95 p-1.5 shadow-lg backdrop-blur-xl"
                >
                  {isSearchingCompanies && (
                    <li className="flex items-center gap-2 px-4 py-5 text-sm font-medium text-[var(--foreground-muted)]" role="status">
                      <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-primary)]" aria-hidden="true" />
                      Loading employer records...
                    </li>
                  )}
                  {filteredCompanies.length > 0 && !isSearchingCompanies && (
                    <li className="px-3 pb-1.5 pt-2 text-[10px] font-bold uppercase tracking-widest text-[var(--foreground-muted)]">
                      Matching employers
                    </li>
                  )}
                  {filteredCompanies.map((company, index) => (
                    <li key={company.name} id={`company-option-${index}`} role="option" aria-selected={activeCompanyIndex === index}>
                      <button
                        type="button"
                        onClick={() => openCompany(company.name)}
                        className={`group flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left transition-all duration-200 ${activeCompanyIndex === index ? "bg-[var(--brand-primary-muted)]" : "hover:bg-[var(--surface-muted)]"}`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Building2 className="h-5 w-5 shrink-0 text-[var(--foreground-muted)] transition-colors group-hover:text-[var(--brand-primary)]" aria-hidden="true" />
                          <div className="min-w-0">
                            <span className="block truncate text-[15px] font-bold text-[var(--foreground)] transition-colors group-hover:text-[var(--brand-primary)]">
                              {company.name}
                            </span>
                            <span className="text-xs font-medium text-[var(--foreground-muted)]">
                              {company.filings.toLocaleString()} certified filings
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-[var(--foreground-muted)] transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-[var(--brand-primary)]" aria-hidden="true" />
                      </button>
                    </li>
                  ))}

                  {filteredCompanies.length === 0 && normalizedCompanySearch.length >= 2 && !isSearchingCompanies && (
                    <li className="px-4 py-6 text-center text-sm font-medium text-[var(--foreground-muted)]">
                      {companyError ?? "No company matches found. Try a legal entity, parent, or former company name."}
                    </li>
                  )}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>

          <div
            id={`${inputId}-name-note`}
            className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/60 px-4 py-3 text-xs font-medium leading-relaxed text-amber-950"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-accent)]" aria-hidden="true" />
            <p>
              <strong>Note:</strong> Employers may be registered with the Department of Labor under a legal entity, parent company, subsidiary, or former name (for example, <em>Facebook</em> vs. <em>Meta Platforms</em>, or <em>Square</em> vs. <em>Block</em>). If your current brand name doesn&apos;t appear, try searching its legal or previous name.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedCompany("");
                  setTitleSearch("");
                  setSelectedYears([]);
                  setShowTrend(false);
                  setTrendJobTitle("all");
                  setIsTrendDropdownOpen(false);
                  setTrendTitleQuery("");
                  setExpandedJob(null);
                }}
                className="group mb-2 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand-primary)] transition-colors hover:text-[var(--brand-primary-hover)]"
              >
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
                Change company
              </button>
              <h3 className="truncate text-2xl font-bold tracking-tight text-[var(--foreground)]">{selectedCompany}</h3>
              <p className="mt-1 text-xs font-medium text-[var(--foreground-muted)] sm:text-sm">
                {companyStats?.totalFilings.toLocaleString()} certified filings &middot; {companyStats?.uniqueRoles.toLocaleString()} job titles &middot; FY {companyStats?.coverageYears}
              </p>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <button
                type="button"
                aria-expanded={showTrend}
                aria-controls="historical-filing-trend-panel"
                onClick={() => setShowTrend((prev) => !prev)}
                className={`inline-flex min-h-[44px] sm:min-h-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                  showTrend
                    ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white shadow-sm"
                    : "border-[var(--border-subtle)] bg-white text-[var(--foreground)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                }`}
              >
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
                Historical Filing Trend
              </button>
              <p className="text-xs font-medium text-[var(--foreground-muted)]">
                Select your job title below to see its historical SOC code.
              </p>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {showTrend && (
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
                    </div>

                    <div className="relative w-full sm:w-80 shrink-0" ref={trendDropdownRef}>
                      <button
                        type="button"
                        aria-expanded={isTrendDropdownOpen}
                        aria-controls="trend-title-dropdown"
                        aria-label="Filter trend by job title"
                        onClick={() => setIsTrendDropdownOpen((prev) => !prev)}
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
                            isTrendDropdownOpen ? "rotate-180" : ""
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {isTrendDropdownOpen && (
                        <div
                          id="trend-title-dropdown"
                          className="absolute right-0 top-full z-40 mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-white p-2 shadow-xl"
                        >
                          <div className="relative mb-1.5">
                            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--foreground-muted)]" aria-hidden="true" />
                            <input
                              type="text"
                              enterKeyHint="search"
                              autoComplete="off"
                              autoCorrect="off"
                              spellCheck={false}
                              value={trendTitleQuery}
                              onChange={(e) => setTrendTitleQuery(e.target.value)}
                              placeholder="Search job titles..."
                              aria-label="Search job titles in trend dropdown"
                              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--background-alt)] py-2 sm:py-1.5 pl-8 pr-3 text-base sm:text-xs font-medium text-[var(--foreground)] outline-none focus:border-[var(--brand-primary)] focus:bg-white"
                            />
                          </div>
                          <ul role="listbox" aria-label="Job titles" className="max-h-[min(240px,35dvh)] overflow-y-auto overscroll-contain divide-y divide-[var(--border-subtle)]">
                            <li role="option" aria-selected={trendJobTitle === "all"}>
                              <button
                                type="button"
                                onClick={() => {
                                  setTrendJobTitle("all");
                                  setIsTrendDropdownOpen(false);
                                  setTrendTitleQuery("");
                                }}
                                className={`flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left text-xs transition-colors ${
                                  trendJobTitle === "all"
                                    ? "bg-[var(--brand-primary-muted)] font-bold text-[var(--brand-primary)]"
                                    : "font-semibold text-[var(--foreground)] hover:bg-[var(--background-alt)]"
                                }`}
                              >
                                <span>All job titles</span>
                                <span className="font-mono text-[11px] text-[var(--foreground-muted)]">
                                  {companyAllYearsTotal.toLocaleString()}
                                </span>
                              </button>
                            </li>
                            {filteredTrendTitleOptions.map((item) => (
                              <li key={item.title} role="option" aria-selected={trendJobTitle === item.title}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTrendJobTitle(item.title);
                                    setIsTrendDropdownOpen(false);
                                    setTrendTitleQuery("");
                                  }}
                                  className={`flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left text-xs transition-colors ${
                                    trendJobTitle === item.title
                                      ? "bg-[var(--brand-primary-muted)] font-bold text-[var(--brand-primary)]"
                                      : "font-medium text-[var(--foreground)] hover:bg-[var(--background-alt)]"
                                  }`}
                                >
                                  <span className="truncate">{item.title}</span>
                                  <span className="shrink-0 font-mono text-[11px] text-[var(--foreground-muted)]">
                                    {item.total.toLocaleString()}
                                  </span>
                                </button>
                              </li>
                            ))}
                            {filteredTrendTitleOptions.length === 0 && (
                              <li className="px-2.5 py-4 text-center text-xs text-[var(--foreground-muted)]">
                                No matching job titles
                              </li>
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>

                  {trendSeries.length > 0 && (() => {
                    const topPadPct = 22;
                    const bottomYPct = 88;
                    const usablePct = bottomYPct - topPadPct;
                    const count = trendSeries.length;
                    const coords = trendSeries.map((point, idx) => {
                      const xPct = ((idx + 0.5) / count) * 100;
                      const yPct =
                        trendMax > 0
                          ? bottomYPct - (point.filings / trendMax) * usablePct
                          : bottomYPct;
                      const sharePct =
                        trendTotal > 0 ? Math.round((point.filings / trendTotal) * 1000) / 10 : 0;
                      return { ...point, xPct, yPct, sharePct };
                    });
                    const linePoints = coords.map((c) => `${c.xPct},${c.yPct}`).join(" ");
                    const areaPoints = `${coords[0].xPct},${bottomYPct} ${linePoints} ${coords[coords.length - 1].xPct},${bottomYPct}`;

                    return (
                      <div ref={trendChartRef} className="rounded-xl border border-[var(--border-subtle)] bg-white px-3 pt-4 pb-3 sm:px-5 sm:pt-5 sm:pb-4">
                        <div
                          className="relative h-44 w-full select-none"
                          role="img"
                          aria-label={`Filing trend line chart: ${coords
                            .map((c) => `FY ${c.year}: ${c.filings.toLocaleString()} filings`)
                            .join(", ")}`}
                          onMouseLeave={() => setHoveredTrendYear(null)}
                        >
                          {/* Subtle horizontal dashed gridlines */}
                          {[topPadPct, topPadPct + usablePct / 2, bottomYPct].map((yVal) => (
                            <div
                              key={yVal}
                              aria-hidden="true"
                              className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-slate-200/90"
                              style={{ top: `${yVal}%` }}
                            />
                          ))}

                          {/* Non-distorting SVG line & gradient area */}
                          <svg
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                            aria-hidden="true"
                          >
                            <defs>
                              <linearGradient id="trendAreaGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="var(--brand-primary)" stopOpacity="0.18" />
                                <stop offset="100%" stopColor="var(--brand-primary)" stopOpacity="0.01" />
                              </linearGradient>
                            </defs>
                            {coords.length > 1 && (
                              <>
                                <polygon points={areaPoints} fill="url(#trendAreaGradient)" />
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

                          {/* Interactive point markers, data labels, and minimal tooltips */}
                          {coords.map((point, idx) => {
                            const activeTrendYear = pinnedTrendYear ?? hoveredTrendYear;
                            const isHovered = activeTrendYear === point.year;
                            const isLeftEdge = idx === 0 && count > 2;
                            const isRightEdge = idx === count - 1 && count > 2;
                            const tooltipAlignClass = isLeftEdge
                              ? "left-0 translate-x-0"
                              : isRightEdge
                                ? "right-0 translate-x-0"
                                : "left-1/2 -translate-x-1/2";

                            return (
                              <div key={point.year}>
                                {isHovered && (
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-[10%] bottom-[12%] border-l border-dashed border-[var(--brand-primary)]/40"
                                    style={{ left: `${point.xPct}%` }}
                                  />
                                )}

                                {/* Data label directly above each dot */}
                                <span
                                  aria-hidden="true"
                                  className={`pointer-events-none absolute -translate-x-1/2 whitespace-nowrap font-mono text-[11px] font-bold transition-opacity ${
                                    isHovered
                                      ? "opacity-0"
                                      : "text-[var(--foreground)] opacity-100"
                                  }`}
                                  style={{
                                    left: `${point.xPct}%`,
                                    top: `calc(${point.yPct}% - 22px)`,
                                  }}
                                >
                                  {point.filings.toLocaleString()}
                                </span>

                                {/* Interactive dot + minimal tooltip */}
                                <div
                                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
                                  style={{ left: `${point.xPct}%`, top: `${point.yPct}%` }}
                                >
                                  {isHovered && (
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
                                      if (e.pointerType === "mouse") setHoveredTrendYear(point.year);
                                    }}
                                    onFocus={(e) => {
                                      if (e.currentTarget.matches(":focus-visible")) setHoveredTrendYear(point.year);
                                    }}
                                    onBlur={() => setHoveredTrendYear((curr) => (curr === point.year ? null : curr))}
                                    onClick={() => {
                                      setPinnedTrendYear((curr) => (curr === point.year ? null : point.year));
                                      setHoveredTrendYear(null);
                                    }}
                                    aria-label={`FY ${point.year}: ${point.filings.toLocaleString()} filings (${point.sharePct}% of total)`}
                                    className="group flex h-11 w-11 items-center justify-center rounded-full focus:outline-none"
                                  >
                                    <span
                                      className={`block h-3 w-3 rounded-full border-[2.5px] border-[var(--brand-primary)] transition-transform duration-150 ${
                                        isHovered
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

                        {/* X-axis FY labels aligned directly under each point */}
                        <div
                          className="mt-1 grid gap-2 text-center"
                          style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
                        >
                          {coords.map((point) => (
                            <span
                              key={point.year}
                              className={`text-xs font-bold transition-colors ${
                                hoveredTrendYear === point.year
                                  ? "text-[var(--brand-primary)]"
                                  : "text-[var(--foreground-muted)]"
                              }`}
                            >
                              FY {point.year}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  <p className="text-[11px] font-medium text-[var(--foreground-muted)]">
                    Note: Reflects certified DOL LCA disclosures in this database (FY 2026 includes filings through Q3).
                  </p>
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          {/* Job Title Search & Sort */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" aria-label="Employer role filters">
            <label className="relative group block">
              <span className="sr-only">Filter by your job title</span>
              <div className="relative flex items-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white transition-all duration-300 focus-within:border-[var(--brand-primary)] focus-within:ring-4 focus-within:ring-[var(--ring-subtle)]">
                <Search className="ml-3.5 h-4 w-4 shrink-0 text-[var(--foreground-muted)] transition-colors group-focus-within:text-[var(--brand-primary)]" aria-hidden="true" />
                <input
                  type="text"
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  value={titleSearch}
                  onChange={(e) => setTitleSearch(e.target.value)}
                  placeholder="Search your job title (e.g. Software Engineer, Data Scientist)"
                  className="min-h-11 w-full border-0 bg-transparent px-3 py-2.5 text-base sm:text-sm font-semibold text-[var(--foreground)] outline-none focus:ring-0 placeholder:text-slate-400 placeholder:font-medium"
                />
                {titleSearch && (
                  <button
                    type="button"
                    onClick={() => setTitleSearch("")}
                    className="mr-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--foreground-muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
                    aria-label="Clear job title filter"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </label>

            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <span className="text-xs font-semibold text-[var(--foreground-muted)]" aria-live="polite">
                {preparedTitles.length.toLocaleString()} title{preparedTitles.length !== 1 ? "s" : ""}
              </span>
              <label className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-white px-3">
                <SlidersHorizontal className="h-4 w-4 text-[var(--foreground-muted)]" aria-hidden="true" />
                <span className="sr-only">Sort titles</span>
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="bg-transparent text-base sm:text-sm font-semibold text-[var(--foreground)] outline-none"
                  aria-label="Sort titles"
                >
                  <option value="filings">Most filings</option>
                  <option value="alphabetical">A–Z</option>
                </select>
              </label>
            </div>
          </div>

          {/* Multi-Year Checkbox Slicer */}
          {availableYears.length > 0 && (
            <fieldset className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--background-alt)] px-3.5 py-2.5">
              <legend className="sr-only">Filter by filing years</legend>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--foreground-muted)] mr-1">
                <CalendarDays className="h-3.5 w-3.5 text-[var(--brand-primary)]" aria-hidden="true" />
                Filing years:
              </span>

              {availableYears.map((year) => {
                const isChecked = selectedYears.includes(year);
                return (
                  <label
                    key={year}
                    className={`inline-flex min-h-[44px] sm:min-h-0 cursor-pointer select-none items-center gap-1.5 rounded-lg border px-3 py-2 sm:px-2.5 sm:py-1 text-xs font-semibold transition-colors ${
                      isChecked
                        ? "border-[var(--brand-primary)] bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]"
                        : "border-[var(--border-subtle)] bg-white text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleYear(year)}
                      className="h-4 w-4 sm:h-3.5 sm:w-3.5 rounded accent-[var(--brand-primary)]"
                    />
                    <span>{year}</span>
                  </label>
                );
              })}

              {selectedYears.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedYears([])}
                  className="ml-auto inline-flex min-h-[44px] sm:min-h-0 items-center px-2 sm:px-0 text-xs font-bold text-[var(--brand-primary)] hover:underline"
                >
                  All years
                </button>
              )}
            </fieldset>
          )}

          {selectedYears.length > 0 && (
            <p className="text-xs font-medium text-[var(--foreground-muted)]">
              Showing filings strictly from <span className="font-bold text-[var(--foreground)]">FY {activeYearsLabel}</span>.
            </p>
          )}

          <div className="overflow-hidden rounded-[var(--radius-surface)] border border-[var(--border-subtle)] bg-white" aria-live="polite">
            <div className="hidden grid-cols-[minmax(0,1fr)_140px_130px_32px] gap-4 border-b border-[var(--border-subtle)] bg-[var(--background-alt)] px-4 py-2.5 text-[11px] font-bold uppercase tracking-widest text-[var(--foreground-muted)] md:grid">
              <span>Job title</span>
              <span>Primary SOC</span>
              <span>Filings</span>
              <span className="sr-only">Expand</span>
            </div>

            {visibleTitles.map((item) => {
              const isExpanded = expandedJob === item.title;
              return (
                <div key={item.title} className="border-b border-[var(--border-subtle)] last:border-b-0">
                  <button
                    type="button"
                    onClick={() => setExpandedJob(isExpanded ? null : item.title)}
                    className={`group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-4 py-3.5 text-left transition-colors md:grid-cols-[minmax(0,1fr)_140px_130px_32px] md:gap-4 ${
                      isExpanded ? "bg-[var(--brand-primary-muted)]/50" : "hover:bg-[var(--background-alt)]"
                    }`}
                    aria-expanded={isExpanded}
                  >
                    <div className="min-w-0 col-span-1">
                      <h4 className="break-words text-[15px] font-bold leading-snug text-[var(--foreground)]">
                        {item.title}
                      </h4>
                      <p className="mt-0.5 text-xs font-medium text-[var(--foreground-muted)]">
                        {item.primaryOption.t}
                        {item.options.length > 1 ? ` · ${item.options.length} SOCs filed` : ""}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 md:hidden">
                        <span className="font-mono text-xs font-bold text-[var(--brand-primary)]">
                          {formatSocCode(item.primaryOption.s)}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">&middot;</span>
                        <span className="text-xs font-semibold text-[var(--foreground-muted)]">
                          {item.totalFilings.toLocaleString()} filing{item.totalFilings !== 1 ? "s" : ""}
                        </span>
                      </div>
                    </div>
                    <span className="hidden md:inline font-mono text-xs font-bold text-[var(--brand-primary)]">
                      {formatSocCode(item.primaryOption.s)}
                    </span>
                    <span className="hidden md:inline text-xs font-semibold text-[var(--foreground-muted)]">
                      {item.totalFilings.toLocaleString()} filing{item.totalFilings !== 1 ? "s" : ""}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 justify-self-end text-[var(--foreground-muted)] transition-transform duration-200 ${
                        isExpanded ? "rotate-180 text-[var(--brand-primary)]" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.04, 0.62, 0.23, 0.98] }}
                      >
                        <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] bg-[var(--background-alt)] px-4">
                          {item.options.map((option, optionIndex) => (
                            <div
                              key={`${item.title}-${option.s}-${optionIndex}`}
                              className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-[var(--foreground)]">
                                  <span className="font-mono text-[var(--brand-primary)]">
                                    {formatSocCode(option.s)}
                                  </span>{" "}
                                  &mdash; {option.t}
                                </p>
                                <p className="mt-0.5 text-xs font-medium text-[var(--foreground-muted)]">
                                  {option.scopedFilings.toLocaleString()} filing{option.scopedFilings !== 1 ? "s" : ""}
                                  {option.scopedYears.length > 0 ? ` · Years: ${option.scopedYears.join(", ")}` : ""}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => goToWageMap(option)}
                                className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[var(--brand-primary-hover)]"
                              >
                                Open map
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}

            {preparedTitles.length === 0 && (
              <div className="px-4 py-10 text-center">
                <Search className="mx-auto h-8 w-8 text-[var(--border-strong)]" aria-hidden="true" />
                <p className="mt-2.5 text-sm font-bold text-[var(--foreground)]">No matching job titles</p>
                <p className="mx-auto mt-1 max-w-sm text-xs font-medium leading-5 text-[var(--foreground-muted)]">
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
                    className="btn-secondary mt-4 !min-h-9 !px-4 !py-1.5 text-xs"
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
                className="btn-secondary !rounded-full !px-7 text-sm"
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
