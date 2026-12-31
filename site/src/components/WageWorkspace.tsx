"use client";

import { Suspense, useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { BookOpen, ChevronDown, Loader2, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import JobSearch from "@/components/JobSearch";
import InfoTooltip from "@/components/InfoTooltip";
import {
  DEFAULT_JOB_TITLE,
  DEFAULT_SALARY,
  DEFAULT_SOC_CODE,
  formatSocCode,
  getBaseSocCode,
  isValidSocFormat,
  parseSalaryParam,
  resolveMapSocCode,
} from "@/lib/soc";
import { loadSocFullData, loadSocSearchIndex, type SocFullEntry } from "@/lib/socData";
import type { MapViewMode } from "@/components/wage-map/types";

const HOURS_PER_YEAR = 2080;

const WageMap = dynamic(() => import("@/components/WageMap"), {
  ssr: false,
  loading: () => (
    <div
      className="h-[520px] w-full rounded-[var(--radius-surface)] border border-[var(--border-subtle)] bg-white p-4 flex flex-col gap-3"
      aria-label="Loading wage map"
    >
      <div className="h-10 w-full animate-pulse rounded-lg bg-[var(--surface-muted)]" />
      <div className="flex-1 w-full animate-pulse rounded-xl bg-[var(--background-alt)]" />
    </div>
  ),
});

const LcaSearch = dynamic(() => import("@/components/LcaSearch"), {
  ssr: false,
  loading: () => (
    <div className="h-40 w-full animate-pulse rounded-xl bg-[var(--surface-muted)]" aria-label="Loading employer search" />
  ),
});

const VALID_STATE_CODES = new Set([
  "AL","AK","AZ","AR","CA","CO","CT","DE","DC","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA",
  "ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR",
  "PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY","PR","VI","GU","MP","AS",
]);

function parseStateParam(raw: string | null): string {
  if (!raw) return "";
  const upper = raw.trim().toUpperCase();
  return VALID_STATE_CODES.has(upper) ? upper : "";
}

function parseModeParam(raw: string | null): MapViewMode {
  return raw === "projected2027" ? "projected2027" : "current";
}

function parseCompareParam(raw: string | null): string[] {
  if (!raw) return [];
  const normalized = raw
    .split(",")
    .map((part) => part.trim())
    .filter((part) => /^\d{4,5}$/.test(part))
    .map((part) => part.padStart(5, "0"));
  return Array.from(new Set(normalized)).slice(0, 4);
}

interface UrlParamsPayload {
  queryString: string;
  soc: string | null;
  title: string | null;
  salary: number | null;
  state: string | null;
  fips: string | null;
  mode: string | null;
  compare: string | null;
  rangeMin: number | null;
}

/**
 * Isolated leaf client component reading useSearchParams() inside <Suspense fallback={null}>
 * so WageWorkspace itself statically pre-renders in HTML without CSR bailout.
 */
function UrlParamsSync({ onSync }: { onSync: (payload: UrlParamsPayload) => void }) {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();

  useEffect(() => {
    onSync({
      queryString,
      soc: searchParams.get("soc"),
      title: searchParams.get("title"),
      salary: parseSalaryParam(searchParams.get("salary")),
      state: searchParams.get("state"),
      fips: searchParams.get("fips"),
      mode: searchParams.get("mode"),
      compare: searchParams.get("compare"),
      rangeMin: parseSalaryParam(searchParams.get("rangeMin")),
    });
  }, [onSync, queryString, searchParams]);

  return null;
}

export default function WageWorkspace() {
  const [selectedSoc, setSelectedSoc] = useState<string>(DEFAULT_SOC_CODE);
  const [jobTitle, setJobTitle] = useState<string>(DEFAULT_JOB_TITLE);
  const [salary, setSalary] = useState<number | "">(DEFAULT_SALARY);
  const [payPeriod, setPayPeriod] = useState<"annual" | "hourly">("annual");
  const [hourlyDraft, setHourlyDraft] = useState<string>(() =>
    (DEFAULT_SALARY / HOURS_PER_YEAR).toFixed(2)
  );
  const [needsTitleResolve, setNeedsTitleResolve] = useState<boolean>(false);

  const [selectedState, setSelectedState] = useState<string>("");
  const [selectedCountyFips, setSelectedCountyFips] = useState<string>("");
  const [mapViewMode, setMapViewMode] = useState<MapViewMode>("current");
  const [pinnedFips, setPinnedFips] = useState<string[]>([]);
  const [rangeMinRaw, setRangeMinRaw] = useState<string>("");
  const [isSocInputCleared, setIsSocInputCleared] = useState<boolean>(false);

  const [aboutSocOpen, setAboutSocOpen] = useState(false);
  const [aboutSocData, setAboutSocData] = useState<SocFullEntry | null>(null);
  const [aboutSocLoading, setAboutSocLoading] = useState(false);
  const [aboutSocError, setAboutSocError] = useState(false);

  const urlHydrated = useRef(false);
  const [hasAppliedInitialParams, setHasAppliedInitialParams] = useState(false);
  const lastWrittenQuery = useRef<string | null>(null);
  const urlSyncTimerRef = useRef<number | null>(null);
  const [employerSpotlight, setEmployerSpotlight] = useState(false);
  const salaryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (urlSyncTimerRef.current !== null) {
        window.clearTimeout(urlSyncTimerRef.current);
      }
    };
  }, []);

  // Resolve authoritative SOC title when deep-linked via ?soc= without &title=
  useEffect(() => {
    if (!needsTitleResolve || !selectedSoc) return;
    let active = true;
    const targetFull = formatSocCode(selectedSoc);
    const targetBase = getBaseSocCode(selectedSoc);

    loadSocSearchIndex()
      .then((entries) => {
        if (!active) return;
        const match =
          entries.find((e) => formatSocCode(e.code) === targetFull) ||
          entries.find((e) => e.base_soc === targetBase);
        if (match?.title) {
          setJobTitle(match.title);
        }
        setNeedsTitleResolve(false);
      })
      .catch(() => {
        if (active) setNeedsTitleResolve(false);
      });

    return () => {
      active = false;
    };
  }, [needsTitleResolve, selectedSoc]);

  // Lazy-load full soc_data.json only when the user opens "About this SOC"
  useEffect(() => {
    if (!aboutSocOpen || !selectedSoc) return;
    let active = true;
    let settled = false;
    const targetFull = formatSocCode(selectedSoc);
    const targetBase = getBaseSocCode(selectedSoc);

    const startTimer = window.setTimeout(() => {
      if (!active || settled) return;
      setAboutSocLoading(true);
      setAboutSocError(false);
    }, 0);

    loadSocFullData()
      .then((entries) => {
        if (!active) return;
        settled = true;
        window.clearTimeout(startTimer);
        const match =
          entries.find((e) => formatSocCode(e.code) === targetFull) ||
          entries.find((e) => e.base_soc === targetBase) ||
          null;
        setAboutSocData(match);
        setAboutSocError(false);
      })
      .catch(() => {
        if (!active) return;
        settled = true;
        window.clearTimeout(startTimer);
        setAboutSocError(true);
      })
      .finally(() => {
        if (!active) return;
        settled = true;
        window.clearTimeout(startTimer);
        setAboutSocLoading(false);
      });

    return () => {
      active = false;
      window.clearTimeout(startTimer);
    };
  }, [aboutSocOpen, selectedSoc]);

  // Hydrate & sync external URL navigation (initial deep links, back/forward)
  const handleUrlSync = useCallback((payload: UrlParamsPayload) => {
    const isInitial = !urlHydrated.current;
    if (!isInitial && payload.queryString === lastWrittenQuery.current) return;

    if (urlSyncTimerRef.current !== null) {
      window.clearTimeout(urlSyncTimerRef.current);
    }

    urlSyncTimerRef.current = window.setTimeout(() => {
      urlSyncTimerRef.current = null;
      urlHydrated.current = true;
      lastWrittenQuery.current = payload.queryString;

      if (!(isInitial && !payload.queryString)) {
        if (payload.soc) {
          const resolved = resolveMapSocCode(payload.soc);
          if (isValidSocFormat(resolved.mapCode)) {
            setSelectedSoc(resolved.mapCode);
            setIsSocInputCleared(false);
            if (payload.title) {
              setJobTitle(payload.title);
              setNeedsTitleResolve(false);
            } else {
              setJobTitle(`SOC ${resolved.mapCode}`);
              setNeedsTitleResolve(true);
            }
          } else if (!isInitial) {
            setSelectedSoc(DEFAULT_SOC_CODE);
            setJobTitle(payload.title ?? DEFAULT_JOB_TITLE);
            setNeedsTitleResolve(false);
            setIsSocInputCleared(false);
          }
        } else if (payload.title) {
          if (!isInitial) {
            setSelectedSoc(DEFAULT_SOC_CODE);
            setNeedsTitleResolve(false);
            setIsSocInputCleared(false);
          }
          setJobTitle(payload.title);
        } else if (!isInitial) {
          setSelectedSoc(DEFAULT_SOC_CODE);
          setJobTitle(DEFAULT_JOB_TITLE);
          setNeedsTitleResolve(false);
          setIsSocInputCleared(false);
        }

        if (payload.salary !== null) {
          setSalary(payload.salary);
          setHourlyDraft((payload.salary / HOURS_PER_YEAR).toFixed(2));
        } else if (!isInitial) {
          setSalary(DEFAULT_SALARY);
          setHourlyDraft((DEFAULT_SALARY / HOURS_PER_YEAR).toFixed(2));
        }

        if (payload.state !== null) setSelectedState(parseStateParam(payload.state));
        else if (!isInitial) setSelectedState("");

        if (payload.fips !== null) {
          setSelectedCountyFips(/^\d{4,5}$/.test(payload.fips.trim()) ? payload.fips.trim().padStart(5, "0") : "");
        } else if (!isInitial) {
          setSelectedCountyFips("");
        }

        if (payload.mode !== null) setMapViewMode(parseModeParam(payload.mode));
        else if (!isInitial) setMapViewMode("current");

        if (payload.compare !== null) {
          const nextCompare = parseCompareParam(payload.compare);
          setPinnedFips(nextCompare);
          if (nextCompare.length === 0) setRangeMinRaw("");
        } else if (!isInitial) {
          setPinnedFips([]);
          setRangeMinRaw("");
        }

        if (payload.rangeMin !== null && payload.rangeMin > 0) {
          const hasPins =
            payload.compare !== null ? parseCompareParam(payload.compare).length > 0 : false;
          setRangeMinRaw(hasPins ? payload.rangeMin.toLocaleString() : "");
        } else if (!isInitial) {
          setRangeMinRaw("");
        }
      }

      if (isInitial) {
        setHasAppliedInitialParams(true);
      }
    }, 0);
  }, []);

  // Push workspace state into URL query params once initial URL params have hydrated
  useEffect(() => {
    if (!hasAppliedInitialParams) return;

    const currentSearch = window.location.search.replace(/^\?/, "");
    const params = new URLSearchParams(currentSearch);
    if (selectedSoc) params.set("soc", selectedSoc);
    else params.delete("soc");

    if (jobTitle && !needsTitleResolve) params.set("title", jobTitle);
    else if (!jobTitle) params.delete("title");

    if (salary === "") params.delete("salary");
    else params.set("salary", String(salary));

    if (selectedState) params.set("state", selectedState);
    else params.delete("state");

    if (selectedCountyFips) params.set("fips", selectedCountyFips);
    else params.delete("fips");

    if (mapViewMode !== "current") params.set("mode", mapViewMode);
    else params.delete("mode");

    if (pinnedFips.length > 0) params.set("compare", pinnedFips.join(","));
    else params.delete("compare");

    const rangeMinDigits = rangeMinRaw.replace(/[^0-9]/g, "");
    if (rangeMinDigits && pinnedFips.length > 0) params.set("rangeMin", rangeMinDigits);
    else params.delete("rangeMin");

    const nextQuery = params.toString();
    if (nextQuery !== currentSearch) {
      lastWrittenQuery.current = nextQuery;
      const hash = window.location.hash || "";
      const nextUrl = nextQuery ? `/?${nextQuery}${hash}` : `/${hash}`;
      window.history.replaceState(window.history.state, "", nextUrl);
    }
  }, [hasAppliedInitialParams, jobTitle, mapViewMode, needsTitleResolve, pinnedFips, rangeMinRaw, salary, selectedCountyFips, selectedSoc, selectedState]);

  const handleSalaryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (payPeriod === "hourly") {
      const cleaned = e.target.value.replace(/[^0-9.]/g, "");
      const parts = cleaned.split(".");
      const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : cleaned;
      setHourlyDraft(normalized);
      const parsed = Number.parseFloat(normalized);
      if (Number.isFinite(parsed) && parsed >= 0) {
        setSalary(Math.round(parsed * HOURS_PER_YEAR));
      } else {
        setSalary("");
      }
      return;
    }

    const rawValue = e.target.value.replace(/[^0-9]/g, "");
    const nextAnnual = rawValue ? parseInt(rawValue, 10) : "";
    setSalary(nextAnnual);
    setHourlyDraft(nextAnnual === "" ? "" : (nextAnnual / HOURS_PER_YEAR).toFixed(2));
  };

  const handleTogglePayPeriod = (next: "annual" | "hourly") => {
    if (next === payPeriod) return;
    if (next === "hourly") {
      setHourlyDraft(salary === "" ? "" : (salary / HOURS_PER_YEAR).toFixed(2));
    }
    setPayPeriod(next);
  };

  const resetBenchmark = () => {
    setSelectedSoc(DEFAULT_SOC_CODE);
    setJobTitle(DEFAULT_JOB_TITLE);
    setNeedsTitleResolve(false);
    setPayPeriod("annual");
    setSalary(DEFAULT_SALARY);
    setHourlyDraft((DEFAULT_SALARY / HOURS_PER_YEAR).toFixed(2));
    setSelectedState("");
    setSelectedCountyFips("");
    setMapViewMode("current");
    setPinnedFips([]);
    setRangeMinRaw("");
    setIsSocInputCleared(false);
  };

  const handleCountyChange = useCallback((fips: string, stateCode?: string) => {
    setSelectedCountyFips(fips);
    if (stateCode !== undefined) setSelectedState(stateCode);
  }, []);

  const triggerEmployerFocus = () => {
    if (typeof window === "undefined") return;
    window.sessionStorage.setItem("focus-employer-soc", "1");
    window.dispatchEvent(new Event("focus-employer-soc"));
  };

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleFocusEvent = () => {
      const shouldFocus =
        window.location.hash === "#find-soc-employer" ||
        window.sessionStorage.getItem("focus-employer-soc") === "1";
      if (!shouldFocus) return;

      window.sessionStorage.removeItem("focus-employer-soc");
      setEmployerSpotlight(true);

      setTimeout(() => {
        const section = document.getElementById("find-soc-employer");
        const input = document.getElementById("employer-search-input") as HTMLInputElement | null;

        section?.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => input?.focus(), 450);
        setTimeout(() => setEmployerSpotlight(false), 3500);
      }, 150);
    };

    const mountTimer = setTimeout(() => {
      handleFocusEvent();
    }, 100);

    window.addEventListener("focus-employer-soc", handleFocusEvent as EventListener);
    window.addEventListener("hashchange", handleFocusEvent);
    return () => {
      clearTimeout(mountTimer);
      window.removeEventListener("focus-employer-soc", handleFocusEvent as EventListener);
      window.removeEventListener("hashchange", handleFocusEvent);
    };
  }, []);

  const effectiveAnnual = salary === "" ? 0 : salary;

  return (
    <>
      <Suspense fallback={null}>
        <UrlParamsSync onSync={handleUrlSync} />
      </Suspense>

      {/* Primary Benchmark Input Bar — Streamlined so Map appears above the fold */}
      <section
        id="wage-map-workspace"
        aria-label="Occupation and salary benchmark"
        className="scroll-mt-20 card-container p-4 sm:p-5"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Occupation Combobox */}
          <div className="lg:col-span-7 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <label htmlFor="soc-search-input" className="text-[13px] font-semibold text-[var(--foreground)]">
                  Occupation or SOC code
                </label>
                <InfoTooltip
                  label="What is an SOC code?"
                  align="left"
                  content="The Standard Occupational Classification (SOC) code is the 6-digit federal job category used on H-1B LCAs to determine your prevailing wage table. Match day-to-day duties, not just your internal title."
                />
              </div>
              <button
                type="button"
                aria-expanded={aboutSocOpen}
                aria-controls="about-soc-drawer"
                onClick={() => setAboutSocOpen((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-primary)] hover:underline whitespace-nowrap"
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                About this role
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${aboutSocOpen ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>
            </div>

            <JobSearch
              inputId="soc-search-input"
              ariaDescribedBy="soc-search-help"
              initialValue={`${selectedSoc} - ${jobTitle}`}
              onSelect={(soc, title) => {
                if (soc) {
                  setSelectedSoc(soc);
                  setJobTitle(title);
                  setNeedsTitleResolve(false);
                  setIsSocInputCleared(false);
                  setTimeout(() => salaryInputRef.current?.focus(), 100);
                } else {
                  setIsSocInputCleared(true);
                }
              }}
            />

            {isSocInputCleared && (
              <p className="text-xs font-medium text-[var(--brand-accent)]" role="status">
                Map still shows {selectedSoc} ({jobTitle}). Type a job title or SOC code above to switch.
              </p>
            )}

            <p id="soc-search-help" className="text-xs text-[var(--foreground-muted)]">
              Not sure of your SOC?{" "}
              <button
                type="button"
                onClick={triggerEmployerFocus}
                className="text-[var(--brand-primary)] font-semibold hover:underline outline-none"
              >
                Look up past filings by employer
              </button>
            </p>
          </div>

          {/* Salary Input */}
          <div className="lg:col-span-5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <label htmlFor="target-salary" className="text-[13px] font-semibold text-[var(--foreground)]">
                  Base {payPeriod === "hourly" ? "hourly rate" : "annual salary"}
                </label>
                <InfoTooltip
                  label="What compensation counts?"
                  align="right"
                  content="Enter guaranteed base salary only (or hourly rate × 2,080 hrs/yr). Discretionary bonuses, stock/RSUs, and signing bonuses cannot be used to satisfy the H-1B prevailing wage."
                />
              </div>

              <div className="flex items-center gap-2">
                <div
                  role="group"
                  aria-label="Pay period input mode"
                  className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--background-alt)] p-0.5 text-[11px] font-semibold"
                >
                  <button
                    type="button"
                    aria-pressed={payPeriod === "annual"}
                    onClick={() => handleTogglePayPeriod("annual")}
                    className={`rounded-md px-2 py-0.5 transition-colors ${
                      payPeriod === "annual"
                        ? "bg-white text-[var(--foreground)] shadow-xs"
                        : "text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    Annual
                  </button>
                  <button
                    type="button"
                    aria-pressed={payPeriod === "hourly"}
                    onClick={() => handleTogglePayPeriod("hourly")}
                    className={`rounded-md px-2 py-0.5 transition-colors ${
                      payPeriod === "hourly"
                        ? "bg-white text-[var(--foreground)] shadow-xs"
                        : "text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    Hourly
                  </button>
                </div>

                <button
                  type="button"
                  onClick={resetBenchmark}
                  title="Reset to default Software Developer benchmark"
                  aria-label="Reset benchmark"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-[var(--foreground-muted)] transition-colors hover:border-[var(--border-subtle)] hover:bg-[var(--background-alt)] hover:text-[var(--foreground)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <span className="text-[var(--foreground-muted)] font-semibold text-base group-focus-within:text-[var(--brand-primary)] transition-colors">
                  $
                </span>
              </div>
              <input
                id="target-salary"
                ref={salaryInputRef}
                type="text"
                inputMode={payPeriod === "hourly" ? "decimal" : "numeric"}
                enterKeyHint="done"
                aria-describedby="salary-help"
                value={
                  payPeriod === "hourly"
                    ? hourlyDraft
                    : salary === ""
                      ? ""
                      : salary.toLocaleString()
                }
                onChange={handleSalaryChange}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
                className="w-full pl-8 pr-12 py-2.5 min-h-[46px] bg-white border border-[var(--border-subtle)] hover:border-[var(--border-strong)] focus:ring-4 focus:ring-[var(--ring-subtle)] focus:border-[var(--brand-primary)] rounded-[var(--radius-control)] outline-none font-mono text-[var(--foreground)] font-semibold text-[15px] sm:text-base tabular-nums transition-all shadow-[var(--shadow-xs)] placeholder:text-slate-400 placeholder:font-normal"
                placeholder={payPeriod === "hourly" ? "57.69" : "120,000"}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-[var(--foreground-muted)]">
                {payPeriod === "hourly" ? "/hr" : "/yr"}
              </span>
            </div>

            <p id="salary-help" className="text-xs text-[var(--foreground-muted)] tabular-nums">
              {payPeriod === "hourly" ? (
                <>
                  Equals{" "}
                  <span className="font-mono font-semibold text-[var(--foreground)]">
                    ${effectiveAnnual.toLocaleString()}/yr
                  </span>{" "}
                  at 2,080 hrs/yr. Base pay only.
                </>
              ) : (
                <>
                  Approx.{" "}
                  <span className="font-mono font-semibold text-[var(--foreground)]">
                    ${(effectiveAnnual / HOURS_PER_YEAR).toFixed(2)}/hr
                  </span>{" "}
                  at 2,080 hrs/yr. Excludes bonus &amp; equity.
                </>
              )}
            </p>
          </div>
        </div>

        {/* Optional Lazy-Loaded "About this SOC" Drawer */}
        <AnimatePresence initial={false}>
          {aboutSocOpen && (
            <motion.div
              id="about-soc-drawer"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--background-alt)] p-4 space-y-2.5">
                {aboutSocLoading ? (
                  <p className="inline-flex items-center gap-2 text-xs font-medium text-[var(--foreground-muted)]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--brand-primary)]" aria-hidden="true" />
                    Loading O*NET occupation details...
                  </p>
                ) : aboutSocError ? (
                  <p className="text-xs font-medium text-[var(--foreground-muted)]">
                    Could not load occupation description right now.
                  </p>
                ) : aboutSocData ? (
                  <>
                    <div>
                      <p className="text-xs font-semibold text-[var(--brand-primary)]">
                        O*NET Occupation Profile &middot; {formatSocCode(aboutSocData.code)}
                      </p>
                      <h3 className="mt-0.5 text-sm font-semibold text-[var(--foreground)]">{aboutSocData.title}</h3>
                    </div>
                    {aboutSocData.description && (
                      <p className="text-xs leading-relaxed text-[var(--foreground-muted)] max-w-4xl">
                        {aboutSocData.description}
                      </p>
                    )}
                    {aboutSocData.tech_examples && aboutSocData.tech_examples.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[11px] font-semibold text-[var(--foreground-muted)] mr-1">
                          Common tools:
                        </span>
                        {aboutSocData.tech_examples.slice(0, 12).map((tech) => (
                          <span
                            key={tech}
                            className="rounded-md border border-[var(--border-subtle)] bg-white px-2 py-0.5 text-[11px] font-medium text-[var(--foreground)]"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-xs font-medium text-[var(--foreground-muted)]">
                    No extended O*NET profile found for SOC {selectedSoc}.
                  </p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* The Interactive Map + Result Section */}
      <section id="wage-map-section" className="scroll-mt-20" aria-label="County wage level map and calculator">
        <WageMap
          socCode={selectedSoc}
          jobTitle={jobTitle}
          userSalary={effectiveAnnual}
          selectedState={selectedState}
          selectedCountyFips={selectedCountyFips}
          mapViewMode={mapViewMode}
          pinnedFips={pinnedFips}
          rangeMinRaw={rangeMinRaw}
          onStateChange={setSelectedState}
          onCountyChange={handleCountyChange}
          onModeChange={setMapViewMode}
          onPinnedFipsChange={(next) => {
            setPinnedFips(next);
            if (next.length === 0) setRangeMinRaw("");
          }}
          onRangeMinChange={setRangeMinRaw}
        />
      </section>

      {/* Employer Search Section */}
      <motion.section
        id="find-soc-employer"
        animate={employerSpotlight ? { scale: 1.01, y: -3 } : { scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 24 }}
        className={`scroll-mt-24 mt-3 card-container p-5 sm:p-6 transition-colors duration-500 ${
          employerSpotlight
            ? "border-[var(--brand-primary)] ring-4 ring-[var(--ring-subtle)] shadow-[var(--shadow-floating)] relative z-20"
            : "relative z-0"
        }`}
      >
        <div className="mb-5 max-w-3xl">
          <h2 className="text-xl font-bold tracking-[-0.02em] text-[var(--foreground)] sm:text-2xl">
            Find the SOC code your employer used
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--foreground-muted)]">
            Search certified H-1B LCA disclosures (FY 2022–2026 Q3) by company and job title, then open the matched SOC directly on the wage map.
          </p>
        </div>
        <LcaSearch
          inputId="employer-search-input"
          spotlight={employerSpotlight}
          onSelectSoc={(soc, title) => {
            setSelectedSoc(soc);
            setJobTitle(title);
            setNeedsTitleResolve(false);
            setIsSocInputCleared(false);
          }}
        />
      </motion.section>
    </>
  );
}
