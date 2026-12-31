"use client";

import { useState, useEffect, useRef, useMemo, useId, KeyboardEvent } from "react";
import { Search, X, Loader2, AlertCircle, RotateCcw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { formatSocCode } from "@/lib/soc";
import { loadSocSearchIndex, type SocSearchEntry } from "@/lib/socData";

interface JobSearchProps {
  onSelect: (soc: string, title: string) => void;
  initialValue?: string;
  inputId?: string;
  ariaDescribedBy?: string;
}

export default function JobSearch({
  onSelect,
  initialValue = "",
  inputId = "soc-job-search-input",
  ariaDescribedBy,
}: JobSearchProps) {
  const [query, setQuery] = useState(initialValue);
  const [jobs, setJobs] = useState<SocSearchEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const debouncedQuery = useDebounce(query, 150);
  const instanceId = useId();
  const listboxId = `${instanceId}-soc-results`;

  useEffect(() => {
    let active = true;
    let settled = false;

    const startTimer = window.setTimeout(() => {
      if (!active || settled) return;
      setIsLoading(true);
      setLoadError(false);
    }, 0);

    loadSocSearchIndex()
      .then((data) => {
        if (!active) return;
        settled = true;
        window.clearTimeout(startTimer);
        setJobs(data);
        setLoadError(false);
      })
      .catch(() => {
        if (!active) return;
        settled = true;
        window.clearTimeout(startTimer);
        setLoadError(true);
      })
      .finally(() => {
        if (!active) return;
        settled = true;
        window.clearTimeout(startTimer);
        setIsLoading(false);
      });

    return () => {
      active = false;
      window.clearTimeout(startTimer);
    };
  }, [retryCount]);

  useEffect(() => {
    if (!initialValue) return;
    const syncTimer = window.setTimeout(() => setQuery(initialValue), 0);
    return () => window.clearTimeout(syncTimer);
  }, [initialValue]);

  const normalizedQuery = query.trim().toLowerCase();
  const normalizedDebounced = debouncedQuery.trim().toLowerCase();
  const isDebouncing = normalizedQuery !== normalizedDebounced;

  const filtered = useMemo(() => {
    if (normalizedDebounced.length < 2 || debouncedQuery === initialValue) return [];
    const wordBoundaryRegex = new RegExp(`\\b${normalizedDebounced.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`);
    const rank = (j: SocSearchEntry): number => {
      const title = (j.title || "").toLowerCase();
      const code = (j.code || "").toLowerCase();
      if (code === normalizedDebounced || title === normalizedDebounced) return 0;
      if (title.startsWith(normalizedDebounced + " ") || title.startsWith(normalizedDebounced + "s")) return 1;
      if (title.startsWith(normalizedDebounced)) return 2;
      if (wordBoundaryRegex.test(title)) return 3;
      if (code.includes(normalizedDebounced)) return 4;
      return 5;
    };

    return jobs
      .filter(
        (j) =>
          (j.title && j.title.toLowerCase().includes(normalizedDebounced)) ||
          (j.code && j.code.includes(normalizedDebounced))
      )
      .sort((a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title))
      .slice(0, 15);
  }, [debouncedQuery, jobs, initialValue, normalizedDebounced]);

  useEffect(() => {
    const syncTimer = window.setTimeout(() => {
      setIsOpen(query.trim().length >= 2 && query !== initialValue);
      setActiveIndex(-1);
    }, 0);
    return () => window.clearTimeout(syncTimer);
  }, [query, initialValue]);

  useEffect(() => {
    function handleClickOutside(event: PointerEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) setIsOpen(false);
    }
    document.addEventListener("pointerdown", handleClickOutside);
    return () => document.removeEventListener("pointerdown", handleClickOutside);
  }, []);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev < filtered.length - 1 ? prev + 1 : prev));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (isDebouncing) return;
      if (activeIndex >= 0 && filtered[activeIndex]) handleSelect(filtered[activeIndex]);
      else if (filtered.length > 0) handleSelect(filtered[0]);
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    if (activeIndex >= 0 && listRef.current) {
      const activeEl = listRef.current.querySelector<HTMLElement>(`[data-option-index="${activeIndex}"]`);
      activeEl?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [activeIndex]);

  const handleSelect = (job: SocSearchEntry) => {
    const formattedCode = formatSocCode(job.code);
    setQuery(`${formattedCode} - ${job.title}`);
    onSelect(formattedCode, job.title);
    setIsOpen(false);
  };

  return (
    <div className={`relative w-full ${isOpen ? "z-30" : "z-0"}`} ref={wrapperRef}>
      <div className="relative group">
        {isLoading ? (
          <Loader2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted animate-spin" aria-hidden="true" />
        ) : (
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted group-focus-within:text-brand-primary transition-colors duration-150" aria-hidden="true" />
        )}
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-busy={isLoading}
          aria-activedescendant={isOpen && activeIndex >= 0 ? `${instanceId}-soc-option-${activeIndex}` : undefined}
          aria-describedby={ariaDescribedBy}
          placeholder="Search job title or SOC code (e.g. Data Scientist, 15-1252)"
          className="input-field min-h-[var(--control-h-lg)] pl-10 pr-11 text-base font-semibold shadow-[var(--shadow-xs)]"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (filtered.length > 0 || loadError) setIsOpen(true);
          }}
        />
        {query.length > 0 && !isLoading && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              setIsOpen(false);
              onSelect("", "");
              setActiveIndex(-1);
              inputRef.current?.focus();
            }}
            className="btn-icon-sm absolute right-1.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {loadError && (
        <div
          role="alert"
          className="alert alert-warning mt-1.5 items-center justify-between gap-2 px-3 py-2 text-xs font-medium"
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Could not load occupation list.
          </span>
          <button
            type="button"
            onClick={() => setRetryCount((c) => c + 1)}
            className="inline-flex items-center gap-1 font-semibold text-brand-primary hover:underline rounded-[var(--radius-xs)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.ul
            initial={{ opacity: 0, y: -4, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.99, transition: { duration: 0.12 } }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            id={listboxId}
            role="listbox"
            ref={listRef}
            className="absolute w-full mt-1.5 bg-bg-surface border border-border rounded-[var(--radius-lg)] shadow-[var(--shadow-floating)] max-h-[min(320px,38dvh)] overflow-y-auto overscroll-contain z-[var(--z-dropdown)] p-1.5 flex flex-col gap-0.5"
          >
            {loadError ? (
              <li className="px-4 py-5 text-center text-sm text-text-muted font-medium">
                Occupation list unavailable.{" "}
                <button
                  type="button"
                  onClick={() => setRetryCount((c) => c + 1)}
                  className="font-semibold text-brand-primary hover:underline rounded-[var(--radius-xs)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  Try again
                </button>
              </li>
            ) : isDebouncing && filtered.length === 0 ? (
              <li className="flex items-center justify-center gap-2 px-4 py-5 text-sm text-text-muted font-medium" role="status">
                <Loader2 className="h-4 w-4 animate-spin text-brand-primary" aria-hidden="true" />
                Searching occupations...
              </li>
            ) : filtered.length > 0 ? (
              <>
                <li
                  role="presentation"
                  className="px-3 pt-1.5 pb-1 text-xs font-semibold text-text-muted"
                >
                  Matching occupations
                </li>
                {filtered.map((job, idx) => {
                  const formattedCode = formatSocCode(job.code);
                  const isActive = idx === activeIndex;

                  return (
                    <li
                      key={`${job.code}-${idx}`}
                      id={`${instanceId}-soc-option-${idx}`}
                      data-option-index={idx}
                      role="option"
                      aria-selected={isActive}
                      className={`px-3 py-2.5 rounded-[var(--radius-md)] cursor-pointer transition-colors flex justify-between items-center gap-3 ${
                        isActive
                          ? "bg-brand-primary-muted text-brand-primary"
                          : "hover:bg-bg-main text-text-primary"
                      }`}
                      onClick={() => handleSelect(job)}
                      onMouseEnter={() => setActiveIndex(idx)}
                    >
                      <span className="font-medium text-sm truncate">{job.title}</span>
                      <span
                        className={`type-numeric text-xs font-semibold text-right min-w-[74px] px-2 py-0.5 rounded-[var(--radius-sm)] ${
                          isActive
                            ? "bg-bg-surface border border-brand-primary-border text-brand-primary"
                            : "bg-bg-subtle text-text-muted-strong"
                        }`}
                      >
                        {formattedCode}
                      </span>
                    </li>
                  );
                })}
              </>
            ) : (
              <li className="px-4 py-6 text-sm text-text-muted text-center">
                No matches found. Try <span className="font-semibold text-text-primary">&quot;software&quot;</span>,{" "}
                <span className="font-semibold text-text-primary">&quot;analyst&quot;</span>, or a SOC code.
              </li>
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
