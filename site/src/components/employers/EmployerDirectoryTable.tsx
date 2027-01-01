"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown, Search, X } from "lucide-react";
import { formatUsd, type EmployerIndexEntry } from "@/lib/employerHelpers";

type SortKey = "rank" | "name" | "certified" | "medianSalary" | "l4Pct" | "belowEst2027L1Pct";
type SortDir = "asc" | "desc";

const SORT_OPTIONS: Array<{ key: SortKey; label: string; defaultDir: SortDir }> = [
  { key: "rank", label: "Rank", defaultDir: "asc" },
  { key: "name", label: "Employer", defaultDir: "asc" },
  { key: "certified", label: "Certified LCAs", defaultDir: "desc" },
  { key: "medianSalary", label: "Median Base", defaultDir: "desc" },
  { key: "l4Pct", label: "Level IV %", defaultDir: "desc" },
  { key: "belowEst2027L1Pct", label: "Est. 27 < L1 %", defaultDir: "desc" },
];

export default function EmployerDirectoryTable({
  entries,
}: {
  entries: EmployerIndexEntry[];
}) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const handleSort = (key: SortKey, defaultDir: SortDir) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(defaultDir);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? entries.filter((e) => {
          const hay = `${e.name} ${e.hqState} ${e.topSoc} ${e.topSocTitle}`.toLowerCase();
          return hay.includes(q);
        })
      : [...entries];

    const mult = sortDir === "asc" ? 1 : -1;
    list.sort((a, b) => {
      if (sortKey === "name") {
        return a.name.localeCompare(b.name) * mult;
      }
      const av = a[sortKey];
      const bv = b[sortKey];
      if (av !== bv) return (av - bv) * mult;
      return a.rank - b.rank;
    });
    return list;
  }, [entries, query, sortKey, sortDir]);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <label htmlFor="employer-directory-filter" className="sr-only">
            Filter top 1,000 H-1B employers
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted"
            aria-hidden="true"
          />
          <input
            id="employer-directory-filter"
            type="text"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter company, state, or SOC..."
            className="input-field pl-9 pr-10 text-base sm:text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear filter"
              className="btn-icon-sm absolute right-1 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <p className="type-caption type-numeric text-text-muted" aria-live="polite">
          {query.trim()
            ? `Showing ${filtered.length.toLocaleString("en-US")} of ${entries.length.toLocaleString("en-US")} employers`
            : `${entries.length.toLocaleString("en-US")} employers`}
        </p>
      </div>

      <div role="group" aria-label="Sort top 1,000 employers table" className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-semibold text-text-muted">Sort by:</span>
        {SORT_OPTIONS.map((opt) => {
          const active = sortKey === opt.key;
          const Icon = !active ? ArrowUpDown : sortDir === "asc" ? ArrowUp : ArrowDown;
          return (
            <button
              key={opt.key}
              type="button"
              aria-pressed={active}
              onClick={() => handleSort(opt.key, opt.defaultDir)}
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-[var(--radius-control)] border px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                active
                  ? "border-brand-primary bg-brand-primary-muted text-brand-primary"
                  : "border-border bg-bg-surface text-text-muted hover:border-border-strong hover:text-text-primary"
              }`}
            >
              <span>{opt.label}</span>
              <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <p role="status" className="rounded-[var(--radius-control)] border border-border bg-bg-subtle px-3 py-2 text-xs font-medium text-text-muted-strong">
          No matching employer in the top 1,000 profiles. Try the full Employer SOC Lookup.
        </p>
      ) : (
        <div className="space-y-2">
          <p className="type-caption sm:hidden">
            Scroll sideways to view wage tiers, surveys, and 2027 exposure
          </p>
          <div className="card-container overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left">
                <thead className="table-header-row">
                  <tr>
                    <th className="px-3 py-2.5 w-12">#</th>
                    <th className="px-2.5 py-2.5">Employer</th>
                    <th className="px-2 py-2.5 text-right">Certified</th>
                    <th className="px-2 py-2.5 text-right">Median</th>
                    <th className="px-2 py-2.5 text-right">L1</th>
                    <th className="px-2 py-2.5 text-right">L2</th>
                    <th className="px-2 py-2.5 text-right">L3</th>
                    <th className="px-2 py-2.5 text-right">L4</th>
                    <th className="px-2 py-2.5 text-right">Survey</th>
                    <th className="px-2 py-2.5 text-right">3rd-Party</th>
                    <th className="px-3 py-2.5 text-right whitespace-nowrap">Est. 27 &lt; L1</th>
                  </tr>
                </thead>
                <tbody className="bg-bg-surface">
                  {filtered.map((entry) => (
                    <tr key={entry.slug} className="hover:bg-bg-main transition-colors">
                      <td className="table-cell px-3 type-numeric text-text-muted">{entry.rank}</td>
                      <td className="table-cell px-2.5">
                        <Link
                          href={`/employers/${entry.slug}`}
                          prefetch={false}
                          className="font-semibold text-text-primary hover:text-brand-primary hover:underline"
                        >
                          {entry.name}
                        </Link>
                        {(entry.hqState || entry.topSoc) && (
                          <span className="block type-caption font-normal text-text-muted">
                            {entry.hqState ? `${entry.hqState}` : ""}
                            {entry.hqState && entry.topSoc ? " · " : ""}
                            {entry.topSoc ? `${entry.topSoc}` : ""}
                          </span>
                        )}
                      </td>
                      <td className="table-cell px-2 text-right type-numeric font-semibold">
                        {entry.certified.toLocaleString("en-US")}
                      </td>
                      <td className="table-cell px-2 text-right type-numeric">
                        {formatUsd(entry.medianSalary)}
                      </td>
                      <td className="table-cell px-2 text-right type-numeric text-wage-l1-text">{entry.l1Pct}%</td>
                      <td className="table-cell px-2 text-right type-numeric text-wage-l2-text">{entry.l2Pct}%</td>
                      <td className="table-cell px-2 text-right type-numeric text-wage-l3-text">{entry.l3Pct}%</td>
                      <td className="table-cell px-2 text-right type-numeric text-wage-l4-text">{entry.l4Pct}%</td>
                      <td className="table-cell px-2 text-right type-numeric text-text-secondary">{entry.surveyPct}%</td>
                      <td className="table-cell px-2 text-right type-numeric text-text-secondary">{entry.secondaryYesPct}%</td>
                      <td className="table-cell px-3 text-right type-numeric font-semibold text-text-primary">
                        {entry.modeledCount > 0 ? `${entry.belowEst2027L1Pct}%` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
