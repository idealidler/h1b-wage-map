"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { WAGE_RULE_2027_PAGE_PATH } from "@/lib/wageRule2027";

/** Prominent landing announcement bar transferring visitors to the 2027 H-1B Wage Rule guide. */
export default function WageRuleTopBanner() {
  return (
    <div
      className="border-b border-amber-300/80 bg-gradient-to-r from-amber-50 via-amber-50/90 to-orange-50/70"
      role="region"
      aria-label="New 2027 H-1B wage rule announcement"
    >
      <Link
        href={WAGE_RULE_2027_PAGE_PATH}
        prefetch={false}
        onClick={() => trackEvent("wage_rule_cta_clicked", { placement: "top_banner" })}
        className="group mx-auto flex min-h-[44px] max-w-7xl items-center justify-between gap-2.5 px-4 py-2 text-amber-950 transition-colors hover:bg-amber-100/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 sm:px-6"
      >
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--foreground)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
            <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
            New
          </span>
          <p className="truncate text-xs font-bold sm:text-sm">
            <span className="sm:hidden">New 2027 H-1B Wage Rule</span>
            <span className="hidden sm:inline lg:hidden">2027 H-1B Wage Rule &mdash; Feb 9 Changes</span>
            <span className="hidden lg:inline">
              All about New Wage Rule for 2027 March Lottery &mdash; Feb 9, 2027 DOL Prevailing Wage Changes
            </span>
          </p>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-300/90 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-950 shadow-2xs transition-colors group-hover:border-[var(--brand-primary)] group-hover:text-[var(--brand-primary)] sm:text-xs">
          <span>Read Guide</span>
          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </Link>
    </div>
  );
}
