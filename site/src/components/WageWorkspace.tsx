"use client";

import { Suspense, useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { BookOpen, ChevronDown, Loader2, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import JobSearch from "@/components/JobSearch";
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
      className="h-[500px] w-full animate-pulse rounded-2xl bg-slate-100 md:h-[650px]"
      aria-label="Loading wage map"
    />
  ),
});

const LcaSearch = dynamic(() => import("@/components/LcaSearch"), {
  ssr: false,
  loading: () => (
    <div className="h-48 w-full animate-pulse rounded-xl bg-slate-100" aria-label="Loading employer search" />
  ),
});

function parseModeParam(raw: string | null): MapViewMode {
  return raw === "projected2027" ? "projected2027" : "current";
}

function parseCompareParam(raw: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter((part) => /^\d{4,5}$/.test(part))
    .map((part) => part.padStart(5, "0"))
    .slice(0, 4);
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

  const [aboutSocOpen, setAboutSocOpen] = useState(false);
  const [aboutSocData, setAboutSocData] = useState<SocFullEntry | null>(null);
  const [aboutSocLoading, setAboutSocLoading] = useState(false);
  const [aboutSocError, setAboutSocError] = useState(false);

  const urlHydrated = useRef(false);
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
    urlHydrated.current = true;
    if (!isInitial && payload.queryString === lastWrittenQuery.current) return;
    lastWrittenQuery.current = payload.queryString;
    if (isInitial && !payload.queryString) return;

    if (urlSyncTimerRef.current !== null) {
      window.clearTimeout(urlSyncTimerRef.current);
    }

    urlSyncTimerRef.current = window.setTimeout(() => {
      urlSyncTimerRef.current = null;
      if (payload.soc) {
        const resolved = resolveMapSocCode(payload.soc);
        if (isValidSocFormat(resolved.mapCode)) {
          setSelectedSoc(resolved.mapCode);
          if (payload.title) {
            setJobTitle(payload.title);
            setNeedsTitleResolve(false);
          } else {
            setJobTitle(`SOC ${resolved.mapCode}`);
            setNeedsTitleResolve(true);
          }
        }
      } else if (payload.title) {
        setJobTitle(payload.title);
      }

      if (payload.salary !== null) {
        setSalary(payload.salary);
        setHourlyDraft((payload.salary / HOURS_PER_YEAR).toFixed(2));
      }
      if (payload.state !== null) setSelectedState(payload.state.toUpperCase());
      if (payload.fips !== null) {
        setSelectedCountyFips(/^\d{4,5}$/.test(payload.fips.trim()) ? payload.fips.trim().padStart(5, "0") : "");
      }
      if (payload.mode !== null) setMapViewMode(parseModeParam(payload.mode));
      if (payload.compare !== null) setPinnedFips(parseCompareParam(payload.compare));
    }, 0);
  }, []);

  // Push workspace state into URL query params once initial URL params have hydrated
  useEffect(() => {
    if (!urlHydrated.current) return;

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

    const nextQuery = params.toString();
    if (nextQuery !== currentSearch) {
      lastWrittenQuery.current = nextQuery;
      const hash = window.location.hash || "";
      const nextUrl = nextQuery ? `/?${nextQuery}${hash}` : `/${hash}`;
      window.history.replaceState(window.history.state, "", nextUrl);
    }
  }, [jobTitle, mapViewMode, needsTitleResolve, pinnedFips, salary, selectedCountyFips, selectedSoc, selectedState]);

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
    setSalary(DEFAULT_SALARY);
    setHourlyDraft((DEFAULT_SALARY / HOURS_PER_YEAR).toFixed(2));
    setSelectedState("");
    setSelectedCountyFips("");
    setMapViewMode("current");
    setPinnedFips([]);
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
      {/* Core Controls */}
      <section
        id="wage-map-workspace"
        className="scroll-mt-20 rounded-[var(--radius-surface)] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4 shadow-[var(--shadow-surface)] sm:p-6"
      >
        <div className="mb-3.5 sm:mb-5 border-b border-[var(--border-subtle)] pb-3 sm:pb-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">
              01 / Define your benchmark
            </p>
            <button
              type="button"
              onClick={resetBenchmark}
              className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center gap-1.5 px-2 -mr-2 sm:mr-0 sm:px-0 text-xs font-bold text-[var(--foreground-muted)] transition-colors hover:text-[var(--foreground)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset benchmark
            </button>
          </div>
          <h2 className="mt-0.5 sm:mt-1 text-base sm:text-xl font-bold tracking-tight text-[var(--foreground)]">
            Set the role and compensation
          </h2>
          <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm font-medium text-[var(--foreground-muted)]">
            Choose an official occupation and enter base pay to compare county wage levels.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 ml-1">
              <label htmlFor="soc-search-input" className="text-[13px] font-bold text-[var(--foreground)]">
                Job Title or SOC Code
              </label>
              <button
                type="button"
                aria-expanded={aboutSocOpen}
                aria-controls="about-soc-drawer"
                onClick={() => setAboutSocOpen((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--brand-primary)] hover:underline"
              >
                <BookOpen className="h-3 w-3" aria-hidden="true" />
                About this SOC
                <ChevronDown
                  className={`h-3 w-3 transition-transform ${aboutSocOpen ? "rotate-180" : ""}`}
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
                  setTimeout(() => salaryInputRef.current?.focus(), 100);
                }
              }}
            />
            <p id="soc-search-help" className="text-xs text-[var(--foreground-muted)] font-medium ml-1">
              Don&apos;t know your SOC?{" "}
              <button
                type="button"
                onClick={triggerEmployerFocus}
                className="text-[var(--brand-primary)] font-bold hover:underline transition-colors outline-none py-1 sm:py-0"
              >
                Use Employer Data
              </button>
              .
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 ml-1">
              <label htmlFor="target-salary" className="text-[13px] font-bold text-[var(--foreground)]">
                Target Base {payPeriod === "hourly" ? "Hourly Rate" : "Salary"}
              </label>
              <div
                role="group"
                aria-label="Pay period input mode"
                className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--background-alt)] p-0.5 text-[11px] font-bold"
              >
                <button
                  type="button"
                  aria-pressed={payPeriod === "annual"}
                  onClick={() => handleTogglePayPeriod("annual")}
                  className={`rounded-md px-2 py-0.5 transition-colors ${
                    payPeriod === "annual"
                      ? "bg-white text-[var(--foreground)] shadow-sm"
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
                      ? "bg-white text-[var(--foreground)] shadow-sm"
                      : "text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  Hourly
                </button>
              </div>
            </div>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <span className="text-[var(--foreground-muted)] font-bold text-lg group-focus-within:text-[var(--brand-primary)] transition-colors">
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
                  if (e.key === "Enter") {
                    e.currentTarget.blur();
                  }
                }}
                className="w-full pl-9 pr-16 py-3.5 min-h-[52px] bg-white border border-[var(--border-subtle)] focus:ring-4 focus:ring-[var(--ring-subtle)] focus:border-[var(--brand-primary)] rounded-2xl outline-none text-[var(--foreground)] font-bold text-[17px] transition-all duration-300 shadow-[0_2px_8px_rgba(15,23,42,0.04)] placeholder:text-slate-400 placeholder:font-medium"
                placeholder={payPeriod === "hourly" ? "57.69" : "120,000"}
              />
              <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-xs font-bold text-[var(--foreground-muted)]">
                {payPeriod === "hourly" ? "/hr" : "/yr"}
              </span>
            </div>
            <p id="salary-help" className="text-xs text-[var(--foreground-muted)] font-medium ml-1">
              {payPeriod === "hourly" ? (
                <>
                  Converted at <span className="font-mono font-semibold text-[var(--foreground)]">2,080 hrs/yr</span>{" "}
                  =&nbsp;
                  <span className="font-mono font-bold text-[var(--foreground)]">
                    ${effectiveAnnual.toLocaleString()}/yr
                  </span>
                  . Excludes bonuses and equity.
                </>
              ) : (
                <>
                  Annual base pay only (≈{" "}
                  <span className="font-mono font-semibold text-[var(--foreground)]">
                    ${(effectiveAnnual / HOURS_PER_YEAR).toFixed(2)}/hr
                  </span>{" "}
                  at 2,080 hrs/yr). Exclude bonuses and equity.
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
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--brand-primary)]">
                        O*NET Occupation Profile &middot; {formatSocCode(aboutSocData.code)}
                      </p>
                      <h3 className="mt-0.5 text-sm font-bold text-[var(--foreground)]">{aboutSocData.title}</h3>
                    </div>
                    {aboutSocData.description && (
                      <p className="text-xs font-medium leading-relaxed text-[var(--foreground-muted)]">
                        {aboutSocData.description}
                      </p>
                    )}
                    {aboutSocData.tech_examples && aboutSocData.tech_examples.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--foreground-muted)] mr-1">
                          Sample tools:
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

      {/* The Map Component */}
      <section
        id="wage-map-section"
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-1.5 shadow-[0_4px_20px_rgba(15,23,42,0.04)]"
        aria-label="County wage level map"
      >
        <WageMap
          socCode={selectedSoc}
          jobTitle={jobTitle}
          userSalary={effectiveAnnual}
          selectedState={selectedState}
          selectedCountyFips={selectedCountyFips}
          mapViewMode={mapViewMode}
          pinnedFips={pinnedFips}
          onStateChange={setSelectedState}
          onCountyChange={handleCountyChange}
          onModeChange={setMapViewMode}
          onPinnedFipsChange={setPinnedFips}
        />
      </section>

      {/* Employer Search Section */}
      <motion.section
        id="find-soc-employer"
        animate={employerSpotlight ? { scale: 1.02, y: -5 } : { scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        className={`scroll-mt-32 mt-6 rounded-[var(--radius-surface)] border bg-[var(--surface-raised)] p-5 sm:p-7 transition-colors duration-700 ${
          employerSpotlight
            ? "border-[var(--brand-primary)] ring-4 ring-[var(--ring-subtle)] shadow-[0_16px_40px_rgba(37,99,235,0.12)] relative z-20"
            : "border-[var(--border-subtle)] shadow-[0_2px_12px_rgba(15,23,42,0.03)] relative z-0"
        }`}
      >
        <div className="mb-6 max-w-3xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">
            03 / Find SOC by employer
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
            Find the SOC code your employer used
          </h2>
          <p className="mt-2 text-sm font-medium leading-6 text-[var(--foreground-muted)] sm:text-[15px]">
            Search your company name and job title to view historical certified LCA filings and jump directly to the wage map.
          </p>
        </div>
        <LcaSearch
          inputId="employer-search-input"
          spotlight={employerSpotlight}
          onSelectSoc={(soc, title) => {
            setSelectedSoc(soc);
            setJobTitle(title);
            setNeedsTitleResolve(false);
          }}
        />
      </motion.section>
    </>
  );
}
