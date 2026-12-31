"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

export type SortDirection = "asc" | "desc";

export interface SortColumnOption {
  /** Key matching `data-sort-<key>` attribute on each `<tbody> tr` (kebab/lowercase recommended). */
  key: string;
  /** Visible label shown in the sort bar. */
  label: string;
  /** Value type for comparison. */
  type: "text" | "number";
  /** Initial direction when selecting this column for the first time. */
  defaultDir?: SortDirection;
}

interface SortableTableControlsProps {
  /** DOM `id` of the server-rendered `<table>` to sort. */
  tableId: string;
  /** Available sortable columns. */
  columns: SortColumnOption[];
  /** Column key matching the server's initial row order. */
  defaultKey: string;
  /** Direction matching the server's initial row order. */
  defaultDir?: SortDirection;
  /** Accessible group label for screen readers. */
  ariaLabel?: string;
}

function getRowSortValue(row: HTMLTableRowElement, key: string): string {
  return row.getAttribute(`data-sort-${key}`) ?? "";
}

/**
 * Progressive-enhancement sorter that reorders existing SSR `<tbody> tr` DOM nodes
 * via `data-sort-*` attributes while keeping 100% of rows in static HTML for Googlebot.
 * Preserves `el.hidden` set by `TableSearchFilter`.
 */
export default function SortableTableControls({
  tableId,
  columns,
  defaultKey,
  defaultDir = "desc",
  ariaLabel = "Sort table rows",
}: SortableTableControlsProps) {
  const [sortKey, setSortKey] = useState(defaultKey);
  const [sortDir, setSortDir] = useState<SortDirection>(defaultDir);
  const sortKeyRef = useRef(sortKey);
  const columnsRef = useRef(columns);

  useEffect(() => {
    sortKeyRef.current = sortKey;
  }, [sortKey]);

  useEffect(() => {
    columnsRef.current = columns;
  }, [columns]);

  const handleSort = (col: SortColumnOption) => {
    if (sortKeyRef.current === col.key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(col.key);
      setSortDir(col.defaultDir ?? (col.type === "text" ? "asc" : "desc"));
    }
  };

  useEffect(() => {
    const table = document.getElementById(tableId);
    if (!table) return;
    const tbody = table.querySelector("tbody");
    if (!tbody) return;

    const activeCol = columns.find((col) => col.key === sortKey);
    if (!activeCol) return;

    const rows = Array.from(tbody.querySelectorAll<HTMLTableRowElement>(":scope > tr"));
    const mult = sortDir === "asc" ? 1 : -1;

    rows.sort((a, b) => {
      if (activeCol.type === "number") {
        const av = Number(getRowSortValue(a, sortKey));
        const bv = Number(getRowSortValue(b, sortKey));
        const aMissing = !Number.isFinite(av) || av <= 0;
        const bMissing = !Number.isFinite(bv) || bv <= 0;
        if (aMissing && bMissing) {
          return getRowSortValue(a, "name").localeCompare(getRowSortValue(b, "name"));
        }
        if (aMissing) return 1;
        if (bMissing) return -1;
        if (av !== bv) return (av - bv) * mult;
        return getRowSortValue(a, "name").localeCompare(getRowSortValue(b, "name"));
      }
      return getRowSortValue(a, sortKey).localeCompare(getRowSortValue(b, sortKey)) * mult;
    });

    const fragment = document.createDocumentFragment();
    for (const row of rows) fragment.appendChild(row);
    tbody.appendChild(fragment);

    const headers = table.querySelectorAll<HTMLTableCellElement>("thead th[data-sort-col]");
    headers.forEach((th) => {
      if (th.dataset.sortCol === sortKey) {
        th.setAttribute("aria-sort", sortDir === "asc" ? "ascending" : "descending");
      } else {
        th.setAttribute("aria-sort", "none");
      }
    });
  }, [columns, sortDir, sortKey, tableId]);

  useEffect(() => {
    const table = document.getElementById(tableId);
    if (!table) return;
    const thead = table.querySelector("thead");
    if (!thead) return;

    const clickableHeaders = thead.querySelectorAll<HTMLTableCellElement>("th[data-sort-col]");
    clickableHeaders.forEach((th) => {
      th.classList.add("cursor-pointer", "select-none", "hover:text-[var(--brand-primary)]");
      th.tabIndex = 0;
      th.setAttribute("role", "button");
    });

    const toggleSortForHeader = (th: HTMLTableCellElement | null) => {
      if (!th) return;
      const col = columnsRef.current.find((item) => item.key === th.dataset.sortCol);
      if (!col) return;
      if (sortKeyRef.current === col.key) {
        setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
      } else {
        setSortKey(col.key);
        setSortDir(col.defaultDir ?? (col.type === "text" ? "asc" : "desc"));
      }
    };

    const onClick = (event: Event) => {
      const target = event.target as HTMLElement | null;
      toggleSortForHeader(target?.closest<HTMLTableCellElement>("th[data-sort-col]") ?? null);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const target = event.target as HTMLElement | null;
      const th = target?.closest<HTMLTableCellElement>("th[data-sort-col]") ?? null;
      if (!th) return;
      event.preventDefault();
      toggleSortForHeader(th);
    };

    thead.addEventListener("click", onClick);
    thead.addEventListener("keydown", onKeyDown);
    return () => {
      thead.removeEventListener("click", onClick);
      thead.removeEventListener("keydown", onKeyDown);
      clickableHeaders.forEach((th) => {
        th.classList.remove("cursor-pointer", "select-none", "hover:text-[var(--brand-primary)]");
        th.removeAttribute("tabindex");
        th.removeAttribute("role");
      });
    };
  }, [tableId]);

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="flex flex-wrap items-center gap-1.5"
    >
      <span className="mr-1 text-[11px] font-semibold text-[var(--foreground-muted)]">
        Sort by:
      </span>
      {columns.map((col) => {
        const isActive = sortKey === col.key;
        const Icon = !isActive ? ArrowUpDown : sortDir === "asc" ? ArrowUp : ArrowDown;
        return (
          <button
            key={col.key}
            type="button"
            onClick={() => handleSort(col)}
            aria-pressed={isActive}
            aria-label={
              isActive
                ? `Sort by ${col.label}, currently ${sortDir === "asc" ? "ascending" : "descending"}. Click to reverse.`
                : `Sort by ${col.label}`
            }
            className={`inline-flex min-h-[30px] items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              isActive
                ? "border-[var(--brand-primary)] bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]"
                : "border-[var(--border-subtle)] bg-white text-[var(--foreground-muted)] hover:border-[var(--border-strong)] hover:text-[var(--foreground)]"
            }`}
          >
            <span>{col.label}</span>
            <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
