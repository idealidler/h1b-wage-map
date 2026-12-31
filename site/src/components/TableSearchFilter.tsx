"use client";

import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";

interface TableSearchFilterProps {
  /** CSS selector matching the server-rendered rows or cards to filter. */
  targetSelector: string;
  /** Accessible label for the filter input. */
  label: string;
  /** Placeholder text shown inside the search box. */
  placeholder: string;
  /** Total item count rendered on the server (for live result counter). */
  totalCount: number;
  /** Singular/plural noun for count status text, e.g. "county" / "counties". */
  itemNoun: [string, string];
  /** Optional id for the empty-state message element inside the page. */
  emptyMessage?: string;
}

/**
 * Progressive-enhancement filter that keeps 100% of table rows and directory
 * cards in the static SSR HTML for Googlebot while allowing instant client filtering.
 */
export default function TableSearchFilter({
  targetSelector,
  label,
  placeholder,
  totalCount,
  itemNoun,
  emptyMessage = "No matching items found. Try a different search term.",
}: TableSearchFilterProps) {
  const [query, setQuery] = useState("");
  const [matchCount, setMatchCount] = useState(totalCount);

  useEffect(() => {
    const normalized = query.trim().toLowerCase();
    const elements = document.querySelectorAll<HTMLElement>(targetSelector);
    let visible = 0;

    elements.forEach((el) => {
      const hay = (el.dataset.searchText ?? el.textContent ?? "").toLowerCase();
      const matches = !normalized || hay.includes(normalized);
      if (matches) {
        el.hidden = false;
        visible += 1;
      } else {
        el.hidden = true;
      }
    });

    const timer = window.setTimeout(() => setMatchCount(visible), 0);
    return () => window.clearTimeout(timer);
  }, [query, targetSelector]);

  const totalNoun = totalCount === 1 ? itemNoun[0] : itemNoun[1];

  return (
    <div className="space-y-1.5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <label htmlFor={`filter-${targetSelector.replace(/[^a-z0-9]/gi, "")}`} className="sr-only">
            {label}
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground-muted)]"
            aria-hidden="true"
          />
          <input
            id={`filter-${targetSelector.replace(/[^a-z0-9]/gi, "")}`}
            type="text"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-white pl-9 pr-9 text-sm font-medium text-[var(--foreground)] outline-none transition-colors hover:border-[var(--border-strong)] focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--ring-subtle)] placeholder:text-[var(--foreground-muted)] placeholder:font-normal"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear filter"
              className="absolute right-1 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-md text-[var(--foreground-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <p className="text-xs font-medium text-[var(--foreground-muted)] tabular-nums" aria-live="polite">
          {query.trim()
            ? `Showing ${matchCount.toLocaleString()} of ${totalCount.toLocaleString()} ${totalNoun}`
            : `${totalCount.toLocaleString()} ${totalNoun}`}
        </p>
      </div>

      {query.trim() && matchCount === 0 && (
        <p
          role="status"
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--background-alt)] px-3 py-2 text-xs font-medium text-[var(--foreground-muted)]"
        >
          {emptyMessage}
        </p>
      )}
    </div>
  );
}
