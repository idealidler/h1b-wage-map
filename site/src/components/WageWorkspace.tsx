"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { RotateCcw } from "lucide-react";
import { motion } from "framer-motion";
import JobSearch from "@/components/JobSearch";
import { DEFAULT_JOB_TITLE, DEFAULT_SALARY, DEFAULT_SOC_CODE, formatSocCode } from "@/lib/soc";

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

export default function WageWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialSoc = searchParams.get("soc");
  const initialTitle = searchParams.get("title");
  const initialSalary = Number.parseInt(searchParams.get("salary") || "", 10);

  const [selectedSoc, setSelectedSoc] = useState<string>(
    initialSoc ? formatSocCode(initialSoc) : DEFAULT_SOC_CODE
  );
  const [jobTitle, setJobTitle] = useState<string>(initialTitle || DEFAULT_JOB_TITLE);
  const [salary, setSalary] = useState<number | "">(
    Number.isFinite(initialSalary) ? initialSalary : DEFAULT_SALARY
  );
  const hasMounted = useRef(false);
  const [employerSpotlight, setEmployerSpotlight] = useState(false);
  const salaryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }

    const params = new URLSearchParams(searchParams.toString());
    if (selectedSoc) params.set("soc", selectedSoc);
    else params.delete("soc");
    if (jobTitle) params.set("title", jobTitle);
    else params.delete("title");
    if (salary === "") params.delete("salary");
    else params.set("salary", String(salary));
    const nextQuery = params.toString();
    if (nextQuery !== searchParams.toString()) {
      router.replace(`/?${nextQuery}`, { scroll: false });
    }
  }, [jobTitle, router, salary, searchParams, selectedSoc]);

  const handleSalaryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/[^0-9]/g, "");
    setSalary(rawValue ? parseInt(rawValue, 10) : "");
  };

  const resetBenchmark = () => {
    setSelectedSoc(DEFAULT_SOC_CODE);
    setJobTitle(DEFAULT_JOB_TITLE);
    setSalary(DEFAULT_SALARY);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    const navEntries = window.performance?.getEntriesByType("navigation") || [];
    const isReload =
      navEntries.length > 0 && (navEntries[0] as PerformanceNavigationTiming).type === "reload";

    if (isReload) {
      window.sessionStorage.removeItem("focus-employer-soc");
      if (window.location.hash) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      requestAnimationFrame(() => {
        window.scrollTo(0, 0);
      });
    }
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

  return (
    <>
      {/* Core Controls */}
      <section
        id="wage-map-workspace"
        className="rounded-[var(--radius-surface)] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5 shadow-[var(--shadow-surface)] sm:p-6"
      >
        <div className="mb-5 flex flex-col gap-2 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">
              01 / Define your benchmark
            </p>
            <h2 className="mt-1 text-lg font-bold tracking-tight text-[var(--foreground)] sm:text-xl">
              Set the role and compensation
            </h2>
            <p className="mt-1 text-sm font-medium text-[var(--foreground-muted)]">
              Choose an official occupation and enter annual base pay to compare county wage levels.
            </p>
          </div>
          <button
            type="button"
            onClick={resetBenchmark}
            className="inline-flex items-center gap-1.5 self-start text-xs font-bold text-[var(--foreground-muted)] transition-colors hover:text-[var(--foreground)] sm:self-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset benchmark
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <label htmlFor="soc-search-input" className="text-[13px] font-bold text-[var(--foreground)] ml-1">
              Job Title or SOC Code
            </label>
            <JobSearch
              inputId="soc-search-input"
              ariaDescribedBy="soc-search-help"
              initialValue={`${selectedSoc} - ${jobTitle}`}
              onSelect={(soc, title) => {
                if (soc) {
                  setSelectedSoc(soc);
                  setJobTitle(title);
                  setTimeout(() => salaryInputRef.current?.focus(), 100);
                }
              }}
            />
            <p id="soc-search-help" className="text-xs text-[var(--foreground-muted)] font-medium ml-1">
              Don&apos;t know your SOC?{" "}
              <button
                type="button"
                onClick={triggerEmployerFocus}
                className="text-[var(--brand-primary)] font-bold hover:underline transition-colors outline-none"
              >
                Use Employer Data
              </button>
              .
            </p>
          </div>

          <div className="space-y-2.5">
            <label htmlFor="target-salary" className="text-[13px] font-bold text-[var(--foreground)] ml-1">
              Target Base Salary
            </label>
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
                inputMode="numeric"
                pattern="[0-9]*"
                aria-describedby="salary-help"
                value={salary === "" ? "" : salary.toLocaleString()}
                onChange={handleSalaryChange}
                className="w-full pl-9 pr-4 py-3.5 min-h-[52px] bg-white border border-[var(--border-subtle)] focus:ring-4 focus:ring-[var(--ring-subtle)] focus:border-[var(--brand-primary)] rounded-2xl outline-none text-[var(--foreground)] font-bold text-[17px] transition-all duration-300 shadow-[0_2px_8px_rgba(15,23,42,0.04)] placeholder:text-slate-400 placeholder:font-medium"
                placeholder="120,000"
              />
            </div>
            <p id="salary-help" className="text-xs text-[var(--foreground-muted)] font-medium ml-1">
              Annual base pay only. Exclude bonuses and equity.
            </p>
          </div>
        </div>
      </section>

      {/* The Map Component */}
      <section
        id="wage-map-section"
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-1.5 shadow-[0_4px_20px_rgba(15,23,42,0.04)]"
        aria-label="County wage level map"
      >
        <WageMap socCode={selectedSoc} jobTitle={jobTitle} userSalary={salary === "" ? 0 : salary} />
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
        <div className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">
              03 / Research employer patterns
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[var(--foreground)] sm:text-3xl">
              Find the SOC code your employer actually used
            </h2>
            <p className="mt-2 text-sm font-medium leading-6 text-[var(--foreground-muted)] sm:text-[15px]">
              Enter a company name to review historical certified LCA filings by job title. Use the past SOC mappings as a practical reference before comparing wage levels on the map.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--background-alt)] p-2 text-center sm:min-w-[360px]">
            {[
              ["1", "Search company"],
              ["2", "Review roles"],
              ["3", "Open map"],
            ].map(([step, label]) => (
              <div key={step} className="rounded-xl bg-white px-2 py-2.5">
                <span className="mx-auto flex h-6 w-6 items-center justify-center rounded-full bg-[var(--brand-primary-muted)] text-xs font-bold text-[var(--brand-primary)]">
                  {step}
                </span>
                <span className="mt-1 block text-[11px] font-bold leading-tight text-[var(--foreground-muted)]">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>
        <LcaSearch
          inputId="employer-search-input"
          spotlight={employerSpotlight}
          onSelectSoc={(soc, title) => {
            setSelectedSoc(soc);
            setJobTitle(title);
          }}
        />
      </motion.section>
    </>
  );
}
