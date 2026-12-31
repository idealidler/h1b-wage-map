"use client";

import { ArrowUpRight, ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { resolveMapSocCode, type EmployerSocOption, type ScopedSocOption } from "@/lib/soc";

export interface TitleInsight {
  title: string;
  options: ScopedSocOption[];
  totalFilings: number;
  primaryOption: ScopedSocOption;
}

interface EmployerRoleRowProps {
  item: TitleInsight;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onOpenWageMap: (option: EmployerSocOption) => void;
}

export default function EmployerRoleRow({
  item,
  isExpanded,
  onToggleExpand,
  onOpenWageMap,
}: EmployerRoleRowProps) {
  const primarySoc = resolveMapSocCode(item.primaryOption.s);

  return (
    <div className="border-b border-[var(--border-subtle)] last:border-b-0">
      <button
        type="button"
        onClick={onToggleExpand}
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
              {primarySoc.displayCode}
            </span>
            <span className="text-slate-300" aria-hidden="true">&middot;</span>
            <span className="text-xs font-semibold text-[var(--foreground-muted)]">
              {item.totalFilings.toLocaleString()} filing{item.totalFilings !== 1 ? "s" : ""}
            </span>
          </div>
        </div>
        <span className="hidden md:inline font-mono text-xs font-bold text-[var(--brand-primary)]">
          {primarySoc.displayCode}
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
            className="overflow-hidden"
          >
            <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] bg-[var(--background-alt)] px-4">
              {item.options.map((option, optionIndex) => {
                const resolvedSoc = resolveMapSocCode(option.s);
                return (
                  <div
                    key={`${item.title}-${option.s}-${optionIndex}`}
                    className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--foreground)]">
                        <span className="font-mono text-[var(--brand-primary)]">
                          {resolvedSoc.displayCode}
                        </span>{" "}
                        &mdash; {option.t}
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-[var(--foreground-muted)]">
                        {option.scopedFilings.toLocaleString()} filing{option.scopedFilings !== 1 ? "s" : ""}
                        {option.scopedYears.length > 0 ? ` · Years: ${option.scopedYears.join(", ")}` : ""}
                        {resolvedSoc.mappedFromLegacy
                          ? ` · Maps to 2018 SOC ${resolvedSoc.mapCode} on map`
                          : ""}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenWageMap(option)}
                      className="inline-flex min-h-[44px] sm:min-h-0 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[var(--brand-primary-hover)]"
                    >
                      Open map
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
