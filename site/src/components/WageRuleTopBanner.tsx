"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { WAGE_RULE_2027_PAGE_PATH } from "@/lib/wageRule2027";

/** Slim, high-contrast regulatory update strip linking to the 2027 H-1B Wage Rule guide. */
export default function WageRuleTopBanner() {
  return (
    <div
      className="bg-[var(--color-notice-bg)] text-[var(--color-notice-fg)] border-b border-white/10"
      role="region"
      aria-label="New 2027 H-1B wage rule announcement"
    >
      <Link
        href={WAGE_RULE_2027_PAGE_PATH}
        prefetch={false}
        onClick={() => trackEvent("wage_rule_cta_clicked", { placement: "top_banner" })}
        className="page-container group flex min-h-[40px] items-center justify-between gap-3 py-1.5 transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-notice-accent)]"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex shrink-0 items-center rounded-[var(--radius-sm)] border border-[var(--color-notice-chip-border)] bg-[var(--color-notice-chip-bg)] px-2 py-0.5 text-xs font-semibold tracking-wide text-[var(--color-notice-accent)]">
            Rule update
          </span>
          <p className="truncate text-xs font-medium text-[var(--color-notice-fg)]">
            <span className="sm:hidden">DOL raises H-1B wage floors Feb 9, 2027</span>
            <span className="hidden sm:inline lg:hidden">
              DOL raises H-1B prevailing wage cutoffs on Feb 9, 2027 (34th–88th percentile)
            </span>
            <span className="hidden lg:inline">
              Effective Feb 9, 2027: DOL raises H-1B prevailing wage cutoffs from 17th–67th to 34th–88th percentiles ahead of the March lottery.
            </span>
          </p>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--color-notice-accent)] group-hover:text-[var(--color-notice-fg)] transition-colors whitespace-nowrap">
          <span>Read guide</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </Link>
    </div>
  );
}
