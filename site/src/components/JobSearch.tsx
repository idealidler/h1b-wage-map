"use client";

import { useState, useEffect, useRef, useMemo, KeyboardEvent } from "react";
import { Search, X, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { formatSocCode } from "@/lib/soc";

interface Job { code: string; base_soc: string; title: string; }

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
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const debouncedQuery = useDebounce(query, 150);
  const listboxId = "soc-job-search-results";

  useEffect(() => {
    fetch("/soc_data.json").then((res) => res.json()).then((data: Job[]) => setJobs(data))
      .catch(() => console.error("Failed to load SOC data")).finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!initialValue) return;
    const syncTimer = setTimeout(() => setQuery(initialValue), 0);
    return () => clearTimeout(syncTimer);
  }, [initialValue]);

  const filtered = useMemo(() => {
    if (debouncedQuery.length < 2 || debouncedQuery === initialValue) return [];
    const lowerQuery = debouncedQuery.toLowerCase();
    return jobs
      .filter((j) => (j.title && j.title.toLowerCase().includes(lowerQuery)) || (j.code && j.code.includes(lowerQuery)))
      .sort((a, b) => {
         const aStarts = a.title.toLowerCase().startsWith(lowerQuery);
         const bStarts = b.title.toLowerCase().startsWith(lowerQuery);
         if (aStarts && !bStarts) return -1;
         if (!aStarts && bStarts) return 1;
         return 0;
      }).slice(0, 15);
  }, [debouncedQuery, jobs, initialValue]);

  useEffect(() => {
    const syncTimer = setTimeout(() => {
      setIsOpen(query.trim().length >= 2 && query !== initialValue);
      setActiveIndex(-1);
    }, 0);
    return () => clearTimeout(syncTimer);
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
      if (activeIndex >= 0) handleSelect(filtered[activeIndex]);
      else if (filtered.length > 0) handleSelect(filtered[0]);
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    if (activeIndex >= 0 && listRef.current) {
      const activeEl = listRef.current.children[activeIndex + 1] as HTMLElement;
      if (activeEl) activeEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [activeIndex]);

  const handleSelect = (job: Job) => {
    const formattedCode = formatSocCode(job.code);
    setQuery(`${formattedCode} - ${job.title}`); 
    onSelect(formattedCode, job.title); 
    setIsOpen(false);
  };

  return (
    <div className={`relative w-full ${isOpen ? "z-30" : "z-0"}`} ref={wrapperRef}>
      <div className="relative group">
        {isLoading ? (
          <Loader2 className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[var(--foreground-muted)] animate-spin" aria-hidden="true" />
        ) : (
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[var(--foreground-muted)] group-focus-within:text-[var(--brand-primary)] transition-colors duration-200" aria-hidden="true" />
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
          aria-activedescendant={isOpen && activeIndex >= 0 ? `soc-option-${activeIndex}` : undefined}
          aria-describedby={ariaDescribedBy}
          placeholder="Search occupation or SOC code"
          className="w-full pl-12 pr-12 py-3.5 min-h-[52px] border border-[var(--border-subtle)] rounded-2xl bg-white shadow-[0_2px_8px_rgba(15,23,42,0.04)] focus:ring-4 focus:ring-[var(--ring-subtle)] focus:border-[var(--brand-primary)] focus:outline-none text-[17px] text-[var(--foreground)] transition-all duration-300 font-bold placeholder:text-[var(--foreground-muted)] placeholder:font-medium"
          value={query} 
          onChange={(e) => setQuery(e.target.value)} 
          onKeyDown={handleKeyDown} 
          onFocus={() => { if (filtered.length > 0) setIsOpen(true); }}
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
              className="absolute right-1 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center text-[var(--foreground-muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-all duration-200 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
            >
                <X className="h-4 w-4" />
            </button>
        )}
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.ul
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.15 } }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            id={listboxId}
            role="listbox"
            ref={listRef}
            className="absolute w-full mt-2 bg-white/95 backdrop-blur-xl border border-[var(--border-subtle)] rounded-2xl shadow-lg max-h-[min(320px,38dvh)] overflow-y-auto overscroll-contain z-[100] p-1.5 flex flex-col gap-0.5"
          >
            {filtered.length > 0 ? (
              <>
                <li className="px-3 pt-2 pb-1.5 text-[10px] font-bold text-[var(--foreground-muted)] uppercase tracking-widest ml-1">
                  Top matches
                </li>
                {filtered.map((job, idx) => {
                  const formattedCode = formatSocCode(job.code);
                  const isActive = idx === activeIndex;

                  return (
                    <li
                      key={`${job.code}-${idx}`}
                      id={`soc-option-${idx}`}
                      role="option"
                      aria-selected={isActive}
                      className={`px-3 py-3 rounded-xl cursor-pointer transition-all duration-150 flex justify-between items-center gap-4 ${
                        isActive 
                          ? "bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]" 
                          : "hover:bg-[var(--surface-muted)] text-[var(--foreground)]"
                      }`}
                      onClick={() => handleSelect(job)}
                      onMouseEnter={() => setActiveIndex(idx)}
                    >
                      <span className="font-semibold text-[14px] truncate">{job.title}</span>
                      <div className={`text-xs font-mono font-bold text-right min-w-[72px] px-2 py-1 rounded-md transition-colors ${
                        isActive 
                          ? "bg-white border border-[var(--border-subtle)] text-[var(--brand-primary)] shadow-sm" 
                          : "bg-[var(--surface-muted)] border border-transparent text-[var(--foreground-muted)]"
                      }`}>
                        {formattedCode}
                      </div>
                    </li>
                  );
                })}
              </>
            ) : (
              <li className="px-4 py-6 text-sm text-[var(--foreground-muted)] text-center font-medium">
                No matches found. Try <span className="text-[var(--foreground)]">&quot;software&quot;</span> or <span className="text-[var(--foreground)]">&quot;analyst&quot;</span>.
              </li>
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}