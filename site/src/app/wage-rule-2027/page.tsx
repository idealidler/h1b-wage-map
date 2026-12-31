import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Compass,
  Database,
  ExternalLink,
  Info,
  Layers,
  MapPin,
  Pin,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import FaqAccordion from "@/components/FaqAccordion";
import {
  WAGE_RULE_2027_AFFECTED,
  WAGE_RULE_2027_DATA_NOTICE,
  WAGE_RULE_2027_DISCLAIMER,
  WAGE_RULE_2027_FAQ,
  WAGE_RULE_2027_FEDERAL_REGISTER_URL,
  WAGE_RULE_2027_NOT_AFFECTED,
  WAGE_RULE_2027_PERCENTILES,
  WAGE_RULE_2027_RULE_OF_THUMB,
  WAGE_RULE_2027_TIMELINE,
  WAGE_RULE_2027_TLDR,
} from "@/lib/wageRule2027";

import { buildPageMetadata } from "@/lib/seoMetadata";
import { buildBreadcrumbJsonLd, buildTechArticleJsonLd } from "@/lib/seoSchemas";
import { readWageDataset } from "@/lib/seoData";
import { SITEMAP_LASTMOD } from "@/lib/seoContent";

const METRO_IMPACT_COUNTIES = [
  { fips: "06085", label: "Santa Clara County, CA", sub: "San Jose / Silicon Valley", citySlug: "san-jose-santa-clara-ca" },
  { fips: "53033", label: "King County, WA", sub: "Seattle / Bellevue", citySlug: "seattle-wa" },
  { fips: "36061", label: "New York County, NY", sub: "Manhattan / NYC", citySlug: "new-york-ny" },
  { fips: "48453", label: "Travis County, TX", sub: "Austin", citySlug: "austin-tx" },
  { fips: "17031", label: "Cook County, IL", sub: "Chicago", citySlug: "chicago-il" },
] as const;

function readSoftwareDevMetroImpact() {
  const current = readWageDataset("15-1252", "current");
  const projected = readWageDataset("15-1252", "projected");
  return METRO_IMPACT_COUNTIES.map((m) => ({
    ...m,
    current: current[m.fips] ?? [0, 0, 0, 0],
    projected: projected[m.fips] ?? [0, 0, 0, 0],
  })).filter((row) => row.current[0] > 0 && row.projected[0] > 0);
}

export const metadata: Metadata = buildPageMetadata({
  title: "New 2027 H-1B Wage Levels & Feb 9 Rule",
  description:
    "New 2027 H-1B wage levels raise cutoffs to 34th–88th percentiles on Feb 9, 2027. See Est. 2027 salary ranges, who is affected & March lottery impact.",
  path: "/wage-rule-2027",
  type: "article",
});

interface TierIncreaseStats {
  median_pct_increase: number;
  p25_pct_increase: number;
  p75_pct_increase: number;
}

interface EstimateManifest {
  soc_count?: number;
  total_records?: number;
  valid_records?: number;
  unique_wage_tuples_solved?: number;
  projected_increase_summary?: {
    l1?: TierIncreaseStats;
    l2?: TierIncreaseStats;
    l3?: TierIncreaseStats;
    l4?: TierIncreaseStats;
  };
}

function readEstimateStats() {
  const defaults = {
    socCount: 848,
    totalRecordsLabel: "2.67M",
    validRecordsLabel: "2.63M",
    tuplesSolved: 320261,
    countiesPerSoc: 3145,
    tiers: [
      { tier: "Level I", delta: "+19.2%", range: "IQR +14.2% to +25.2%" },
      { tier: "Level II", delta: "+18.1%", range: "IQR +13.5% to +23.2%" },
      { tier: "Level III", delta: "+17.2%", range: "IQR +13.0% to +22.0%" },
      { tier: "Level IV", delta: "+16.6%", range: "IQR +12.6% to +21.1%" },
    ],
  };

  try {
    const baseManifestPath = path.join(process.cwd(), "public", "jobs-2026-27", "data-manifest.json");
    const estManifestPath = path.join(process.cwd(), "public", "jobs-2027-est", "data-manifest.json");
    const baseManifest = JSON.parse(fs.readFileSync(baseManifestPath, "utf8")) as {
      soc_count?: number;
      counties_per_soc?: number;
      mapped_rows?: number;
    };
    const estManifest = JSON.parse(fs.readFileSync(estManifestPath, "utf8")) as EstimateManifest;

    const socCount = estManifest.soc_count ?? baseManifest.soc_count ?? defaults.socCount;
    const countiesPerSoc = baseManifest.counties_per_soc ?? defaults.countiesPerSoc;
    const totalRows = estManifest.total_records ?? baseManifest.mapped_rows ?? 2666960;
    const validRows = estManifest.valid_records ?? 2629984;
    const tuplesSolved = estManifest.unique_wage_tuples_solved ?? defaults.tuplesSolved;
    const summary = estManifest.projected_increase_summary;

    const formatTier = (tier: string, stats: TierIncreaseStats | undefined, fallback: { tier: string; delta: string; range: string }) => {
      if (!stats) return fallback;
      return {
        tier,
        delta: `+${stats.median_pct_increase.toFixed(1)}%`,
        range: `IQR +${stats.p25_pct_increase.toFixed(1)}% to +${stats.p75_pct_increase.toFixed(1)}%`,
      };
    };

    return {
      socCount,
      countiesPerSoc,
      totalRecordsLabel: `${(totalRows / 1_000_000).toFixed(2)}M`,
      validRecordsLabel: `${(validRows / 1_000_000).toFixed(2)}M`,
      tuplesSolved,
      tiers: [
        formatTier("Level I", summary?.l1, defaults.tiers[0]),
        formatTier("Level II", summary?.l2, defaults.tiers[1]),
        formatTier("Level III", summary?.l3, defaults.tiers[2]),
        formatTier("Level IV", summary?.l4, defaults.tiers[3]),
      ],
    };
  } catch {
    return defaults;
  }
}

export default function WageRule2027Page() {
  const stats = readEstimateStats();

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: WAGE_RULE_2027_FAQ.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />

      <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-10 flex-grow flex flex-col gap-6 sm:gap-8">
        {/* Hero & 10-Second TL;DR */}
        <header className="space-y-5 border-b border-[var(--border-subtle)] pb-6 sm:pb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              prefetch={false}
              className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-xs font-bold text-[var(--brand-primary)] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Wage Map
            </Link>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/90 bg-amber-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-950 sm:text-[11px]">
              <CalendarClock className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
              Final DOL Rule &middot; Effective Feb 9, 2027
            </span>
          </div>

          <div className="space-y-2.5">
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-[var(--foreground)] sm:text-4xl">
              All About the New 2027 H-1B Wage Rule for the March Lottery
            </h1>
            <p className="max-w-3xl text-sm font-medium leading-relaxed text-[var(--foreground-muted)] sm:text-base">
              Starting <strong className="font-bold text-[var(--foreground)]">February 9, 2027</strong>, the U.S. Department of Labor is raising prevailing wage cutoffs across all four H-1B wage levels. Here is what changes in simple words—focused strictly on H-1B filings and the March 2027 lottery.
            </p>
          </div>

          {/* 10-Second TL;DR */}
          <div className="card-container border-l-4 border-l-[var(--brand-primary)] p-4 sm:p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--brand-primary)]">
              10-Second Summary
            </p>
            <ul className="mt-2.5 space-y-2 text-xs font-medium leading-relaxed text-[var(--foreground-muted)] sm:text-sm">
              {WAGE_RULE_2027_TLDR.map((item) => (
                <li key={item.label} className="flex items-start gap-2.5">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand-primary)]"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-bold text-[var(--foreground)]">{item.label}:</strong> {item.text}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* 3-Step Effective Timeline */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Rule rollout timeline">
            {WAGE_RULE_2027_TIMELINE.map((step, index) => (
              <div
                key={step.date}
                className="card-container flex flex-col gap-1.5 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--brand-primary)]">{step.date}</span>
                  <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--foreground-muted)]">
                    0{index + 1}
                  </span>
                </div>
                <h2 className="text-sm font-bold text-[var(--foreground)]">{step.title}</h2>
                <p className="text-xs font-medium leading-relaxed text-[var(--foreground-muted)]">{step.detail}</p>
              </div>
            ))}
          </div>
        </header>

        {/* Visual Percentile Shift Comparison */}
        <section aria-labelledby="percentile-shift-heading" className="card-container p-4 sm:p-6 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--brand-primary)]">
                What Changed in the DOL Formula
              </p>
              <h2 id="percentile-shift-heading" className="mt-1 text-lg font-bold text-[var(--foreground)] sm:text-xl">
                Prevailing Wage Percentile Shift (Levels I–IV)
              </h2>
              <p className="mt-1 text-xs font-medium leading-relaxed text-[var(--foreground-muted)] sm:text-sm">
                DOL sets Level I and Level IV on local BLS wage surveys and splits Level II and III evenly in between. Raising the anchors from 17th–67th to 34th–88th shifts every cutoff higher.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3 text-xs font-semibold text-[var(--foreground-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-slate-300" aria-hidden="true" />
                Current
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--foreground)]">
                <span className="h-2.5 w-2.5 rounded-sm bg-[var(--brand-primary)]" aria-hidden="true" />
                Feb 9, 2027
              </span>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white">
            {/* Scale Header (0th to 100th percentile reference) */}
            <div className="hidden sm:grid sm:grid-cols-[132px_185px_minmax(0,1fr)_84px] sm:items-center sm:gap-5 border-b border-[var(--border-subtle)] bg-[var(--background-alt)] px-5 py-2 text-[10px] font-bold uppercase tracking-wider text-[var(--foreground-muted)]">
              <span>Wage Tier</span>
              <span>Percentile Shift</span>
              <div className="flex items-center justify-between font-mono">
                <span>0th</span>
                <span>25th</span>
                <span className="text-[var(--foreground)]">50th (Median)</span>
                <span>75th</span>
                <span>100th</span>
              </div>
              <span className="text-right">Increase</span>
            </div>

            <div className="divide-y divide-[var(--border-subtle)]">
              {WAGE_RULE_2027_PERCENTILES.map((row) => (
                <div
                  key={row.level}
                  className="flex flex-col gap-3 p-3.5 sm:grid sm:grid-cols-[132px_185px_minmax(0,1fr)_84px] sm:items-center sm:gap-5 sm:px-5 sm:py-4"
                >
                  <div className="flex items-center justify-between sm:block">
                    <div>
                      <p className="text-sm font-bold text-[var(--foreground)]">{row.level}</p>
                      <p className="text-[11px] font-semibold text-[var(--foreground-muted)]">{row.lotteryWeight}</p>
                    </div>
                    <span className="rounded-md bg-[var(--brand-primary-muted)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--brand-primary)] sm:hidden">
                      +{row.pointJump} pts
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 whitespace-nowrap font-mono text-xs sm:text-[13px]">
                    <span className="font-semibold text-[var(--foreground-muted)]">{row.currentLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--foreground-muted)]" aria-hidden="true" />
                    <span className="font-bold text-[var(--brand-primary)]">{row.newLabel}</span>
                    <span className="text-[11px] font-sans font-medium text-[var(--foreground-muted)]">
                      percentile
                    </span>
                  </div>

                  {/* Dual Comparison Bars with 50th-percentile guide line */}
                  <div className="relative space-y-1.5" aria-hidden="true">
                    <div
                      className="pointer-events-none absolute inset-y-0 left-1/2 z-10 border-l border-dashed border-slate-300"
                    />
                    <div className="flex items-center gap-2">
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-slate-400"
                          style={{ width: `${row.currentValue}%` }}
                        />
                      </div>
                      <span className="w-8 text-right font-mono text-[10px] font-semibold text-[var(--foreground-muted)] sm:hidden">
                        {row.currentLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[var(--brand-primary)]"
                          style={{ width: `${row.newValue}%` }}
                        />
                      </div>
                      <span className="w-8 text-right font-mono text-[10px] font-bold text-[var(--brand-primary)] sm:hidden">
                        {row.newLabel}
                      </span>
                    </div>
                  </div>

                  <span className="hidden justify-self-end rounded-md bg-[var(--brand-primary-muted)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--brand-primary)] sm:inline-block">
                    +{row.pointJump} pts
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Practical Rule of Thumb Card */}
          <div className="rounded-xl border border-blue-200/80 bg-[var(--brand-primary-muted)]/45 p-4 space-y-3">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--brand-primary)]">
                  Rule of Thumb &middot; Rough Estimate Only
                </p>
                <h3 className="text-sm font-bold text-[var(--foreground)] sm:text-base">
                  How to estimate future 2027 levels using today&apos;s Wage Map
                </h3>
              </div>
              <span className="self-start rounded-md border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[var(--foreground-muted)] sm:self-auto">
                Not official 2027 numbers
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {WAGE_RULE_2027_RULE_OF_THUMB.map((tip) => (
                <div
                  key={tip.future}
                  className="rounded-xl border border-blue-200/70 bg-white px-3.5 py-2.5 shadow-2xs"
                >
                  <p className="font-mono text-[11px] font-bold text-[var(--brand-primary)]">{tip.future}</p>
                  <p className="mt-1 text-xs font-bold text-[var(--foreground)]">{tip.estimate}</p>
                  <p className="mt-0.5 text-[11px] font-medium leading-snug text-[var(--foreground-muted)]">
                    {tip.note}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-[11px] font-medium leading-relaxed text-[var(--foreground-muted)]">
              <strong className="font-bold text-[var(--foreground)]">Estimate tip:</strong> Check your role on the map today—if your salary clears <strong className="text-[var(--foreground)]">Level III</strong> today, it gives you a rough ballpark around future <strong className="text-[var(--foreground)]">Level II</strong> until DOL publishes official February 2027 dollar tables.
            </p>
          </div>

          <p className="rounded-xl border border-amber-200/80 bg-amber-50/75 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-amber-950">
            <strong className="font-bold">Important clarification:</strong> {WAGE_RULE_2027_DISCLAIMER}
          </p>
        </section>

        {/* Two-Column Practical Guide */}
        <section aria-label="Who this H-1B rule affects" className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="card-container border-t-4 border-t-[var(--brand-primary)] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[var(--foreground)]">Who This Affects (On/After Feb 9, 2027)</h2>
            </div>
            <ul className="space-y-2.5 text-xs font-medium leading-relaxed text-[var(--foreground-muted)] sm:text-[13px]">
              {WAGE_RULE_2027_AFFECTED.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand-primary)]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card-container border-t-4 border-t-[var(--brand-success)] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--brand-success)]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[var(--foreground)]">Who Is Not Retroactively Affected</h2>
            </div>
            <ul className="space-y-2.5 text-xs font-medium leading-relaxed text-[var(--foreground-muted)] sm:text-[13px]">
              {WAGE_RULE_2027_NOT_AFFECTED.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--brand-success)]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* March 2027 Weighted Lottery Connection */}
        <section aria-labelledby="march-lottery-heading" className="card-container p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="hidden rounded-xl border border-blue-200 bg-[var(--brand-primary-muted)] p-2.5 sm:block">
              <Layers className="h-5 w-5 text-[var(--brand-primary)]" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--brand-primary)]">
                Weighted Selection Connection
              </p>
              <h2 id="march-lottery-heading" className="mt-1 text-lg font-bold text-[var(--foreground)] sm:text-xl">
                What This Means for the March 2027 H-1B Lottery
              </h2>
              <p className="mt-1.5 text-xs font-medium leading-relaxed text-[var(--foreground-muted)] sm:text-sm">
                Because USCIS assigns weighted lottery entries based on your OEWS wage level (Level IV = 4x, Level III = 3x, Level II = 2x, Level I = 1x), raising DOL&apos;s wage thresholds right before March 2027 registration directly impacts lottery weighting:
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
            {[
              { step: "1. Your Offer", text: "Offered annual base salary, SOC role, and work county" },
              { step: "2. New Cutoff", text: "Compared against DOL's raised 34th–88th percentile floors" },
              { step: "3. Wage Tier", text: "Same salary could qualify for a lower Level (I–IV)" },
              { step: "4. Lottery Entries", text: "Fewer weighted entries (1x–4x) unless pay clears higher tier" },
            ].map((box) => (
              <div
                key={box.step}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--background-alt)] px-3.5 py-3"
              >
                <p className="font-mono text-[11px] font-bold text-[var(--brand-primary)]">{box.step}</p>
                <p className="mt-1 text-xs font-medium leading-snug text-[var(--foreground)]">{box.text}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
            <Link
              href="/faq"
              prefetch={false}
              className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 text-[var(--brand-primary)] hover:underline"
            >
              Read Weighted H-1B Lottery FAQ
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <span className="text-slate-300" aria-hidden="true">&middot;</span>
            <a
              href={WAGE_RULE_2027_FEDERAL_REGISTER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 text-[var(--foreground-muted)] hover:text-[var(--foreground)] hover:underline"
            >
              Official DOL Rule (FR Doc. 2026-25225)
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* Current Website Wage Data Notice */}
        <section
          aria-labelledby="current-data-notice-heading"
          className="card-container bg-[var(--background-alt)]/70 p-5 space-y-2.5"
        >
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[var(--foreground)]" aria-hidden="true" />
            <h2 id="current-data-notice-heading" className="text-base font-bold text-[var(--foreground)]">
              {WAGE_RULE_2027_DATA_NOTICE.heading}
            </h2>
          </div>
          <div className="space-y-2 text-xs font-medium leading-relaxed text-[var(--foreground-muted)] sm:text-[13px]">
            <p>{WAGE_RULE_2027_DATA_NOTICE.intro}</p>
            <p>
              {WAGE_RULE_2027_DATA_NOTICE.effectiveDateLead}
              <strong className="font-bold text-[var(--foreground)]">
                {WAGE_RULE_2027_DATA_NOTICE.effectiveDateHighlight}
              </strong>
              {WAGE_RULE_2027_DATA_NOTICE.effectiveDateTail}
            </p>
            <p>{WAGE_RULE_2027_DATA_NOTICE.interimNote}</p>
            <p className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-white px-3.5 py-2.5 text-[var(--foreground)]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
              <span>
                <strong className="font-bold">{WAGE_RULE_2027_DATA_NOTICE.caveatLabel}</strong>{" "}
                {WAGE_RULE_2027_DATA_NOTICE.caveatBody}
              </span>
            </p>
          </div>
        </section>

        {/* Mathematical Model & Estimated Dataset Methodology */}
        <section
          aria-labelledby="projection-model-heading"
          className="card-container border-l-4 border-l-[var(--brand-primary)] p-5 sm:p-6 space-y-3"
        >
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--brand-primary)]">
              Map Estimate Methodology
            </p>
            <h2 id="projection-model-heading" className="text-lg font-bold text-[var(--foreground)] sm:text-xl">
              How Our &ldquo;Est. Feb 2027&rdquo; Wage Dataset Is Modeled
            </h2>
            <p className="text-xs font-medium leading-relaxed text-[var(--foreground-muted)] sm:text-[13px]">
              To help you compare current and projected H-1B tiers before DOL publishes official February 2027 FLAG dollar tables, H1B Wage Map generates a parallel estimated dataset across all {stats.socCount.toLocaleString()} SOC codes and {stats.totalRecordsLabel} occupation-county records ({stats.validRecordsLabel} valid records, {stats.tuplesSolved.toLocaleString()} unique wage tuples inverted) using a truncated log-normal inversion:
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--background-alt)] px-3.5 py-3">
              <p className="font-mono text-[11px] font-bold text-[var(--brand-primary)]">1. Invert 2026–27 OEWS</p>
              <p className="mt-1 text-xs font-medium leading-snug text-[var(--foreground)]">
                Recovers each county-role&apos;s log-normal shape (μ, σ) from DOL&apos;s lower-third mean (L1) and upper-two-thirds mean (L4).
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--background-alt)] px-3.5 py-3">
              <p className="font-mono text-[11px] font-bold text-[var(--brand-primary)]">2. Apply 34th / 88th Floors</p>
              <p className="mt-1 text-xs font-medium leading-snug text-[var(--foreground)]">
                Computes projected Level I at the 34th percentile and Level IV at the 88th percentile per FR Doc. 2026-25225.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--background-alt)] px-3.5 py-3">
              <p className="font-mono text-[11px] font-bold text-[var(--brand-primary)]">3. INA Equal Thirds</p>
              <p className="mt-1 text-xs font-medium leading-snug text-[var(--foreground)]">
                Splits the new spread evenly into Level II (~52nd) and Level III (~70th) using the statutory INA § 212(p)(4) formula.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {stats.tiers.map((stat) => (
              <div
                key={stat.tier}
                className="rounded-xl border border-[var(--border-subtle)] bg-white px-3 py-2 text-center"
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--foreground-muted)]">
                  Median {stat.tier} Shift
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[var(--brand-primary)]">{stat.delta}</p>
                <p className="mt-0.5 text-[10px] font-medium text-[var(--foreground-muted)]">{stat.range}</p>
              </div>
            ))}
          </div>

          <p className="text-[11px] font-medium leading-relaxed text-[var(--foreground-muted)]">
            <strong className="font-bold text-[var(--foreground)]">Caveat:</strong> Real BLS/OFLC microdata can differ slightly from a log-normal curve in heavily clustered pay bands, blank territories without published OEWS county data (including Puerto Rico, FIPS 72xxx) cannot be projected, and DHS&apos;s baseline per-tier lottery percentages (~61% / ~46% / ~30% / ~15%) will shift in FY 2028 based on total registrations and how employers adjust offered pay.
          </p>
        </section>

        {/* New Tools Available on H1B Wage Map */}
        <section aria-labelledby="tools-for-2027-heading" className="card-container p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--brand-primary)]">
              Built Into the Site Today
            </p>
            <h2 id="tools-for-2027-heading" className="text-lg font-bold text-[var(--foreground)] sm:text-xl">
              Tools You Can Use Right Now to Model 2027 Scenarios
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--background-alt)] p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--foreground)]">
                <Layers className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
                Current vs. Est. Feb 2027 Toggle
              </div>
              <p className="text-xs font-medium leading-relaxed text-[var(--foreground-muted)]">
                Flip the map between active 2026–27 cutoffs and modeled Feb 2027 floors. Selecting any county shows the tier shift, odds change, and extra salary needed to hold your current tier.
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--background-alt)] p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--foreground)]">
                <TrendingUp className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
                National County Impact Strip
              </div>
              <p className="text-xs font-medium leading-relaxed text-[var(--foreground-muted)]">
                Below the map, see how many of the {stats.countiesPerSoc.toLocaleString()} unweighted U.S. counties hold tier, drop 1 tier, drop 2+ tiers, or fall below estimated Level I at your base pay.
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--background-alt)] p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--foreground)]">
                <Pin className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
                Multi-Location Compare &amp; CSV Export
              </div>
              <p className="text-xs font-medium leading-relaxed text-[var(--foreground-muted)]">
                Pin up to 4 counties side by side, enter an optional salary range minimum, automatically see DHS&apos;s lowest qualifying tier and limiting worksite, and export results to CSV.
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--background-alt)] p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--foreground)]">
                <Compass className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
                State Guides, Top 50 SOCs &amp; Deep Links
              </div>
              <p className="text-xs font-medium leading-relaxed text-[var(--foreground-muted)]">
                Toggle Annual or Hourly pay (2,080 hrs/yr), browse{" "}
                <Link href="/states" prefetch={false} className="font-bold text-[var(--brand-primary)] hover:underline">
                  50 states + D.C.
                </Link>{" "}
                or the{" "}
                <Link href="/soc" prefetch={false} className="font-bold text-[var(--brand-primary)] hover:underline">
                  top 50 H-1B SOC codes
                </Link>
                , and share links preserving county, mode, and pinned locations.
              </p>
            </div>
          </div>
        </section>

        {/* Practical Q&A Accordion */}
        <section aria-labelledby="wage-rule-faq-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 id="wage-rule-faq-heading" className="text-xl font-bold tracking-tight text-[var(--foreground)] sm:text-2xl">
              Practical H-1B Questions Answered
            </h2>
          </div>
          <div className="card-container overflow-hidden rounded-3xl">
            <FaqAccordion items={WAGE_RULE_2027_FAQ} />
          </div>
        </section>

        {/* Bottom Action Card */}
        <section
          aria-label="Check your H-1B wage level tools"
          className="card-container bg-gradient-to-r from-[var(--brand-primary-muted)]/60 to-white p-5 sm:p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
        >
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--brand-primary)]">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Next Step
            </span>
            <h2 className="text-lg font-bold text-[var(--foreground)]">
              Check how your current offer compares across U.S. counties
            </h2>
            <p className="text-xs font-medium text-[var(--foreground-muted)] sm:text-sm">
              Use the Wage Map as your current baseline, or look up which SOC code your employer filed previously.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:shrink-0">
            <Link href="/?mode=projected2027#wage-map-section" prefetch={false} className="btn-primary gap-2 whitespace-nowrap text-sm">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Open Est. Feb 2027 Map
            </Link>
            <Link href="/employers" prefetch={false} className="btn-secondary gap-2 whitespace-nowrap text-sm">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              Find SOC by Employer
            </Link>
          </div>
        </section>

        {/* Build-time Real Metro Impact Table (SOC 15-1252) */}
        <section aria-labelledby="metro-impact-heading" className="space-y-3">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="metro-impact-heading" className="text-xl font-bold tracking-tight text-[var(--foreground)]">
                Example Dollar Impact: Software Developers (SOC 15-1252)
              </h2>
              <p className="text-xs font-medium text-[var(--foreground-muted)]">
                Active 2026–27 DOL OFLC thresholds vs. modeled Est. Feb 2027 projections across 5 major counties.
              </p>
            </div>
            <Link href="/wage-levels-explained" prefetch={false} className="text-xs font-bold text-[var(--brand-primary)] hover:underline whitespace-nowrap">
              Full Level 1–4 guide
            </Link>
          </div>
          <div className="card-container overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[660px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--background-alt)] text-[10px] font-bold uppercase tracking-wider text-[var(--foreground-muted)]">
                    <th className="px-4 py-2.5">Metro / County</th>
                    <th className="px-3 py-2.5 text-right">Level I (Now → Est. 27)</th>
                    <th className="px-3 py-2.5 text-right">Level II (Now → Est. 27)</th>
                    <th className="px-3 py-2.5 text-right">Level III (Now → Est. 27)</th>
                    <th className="px-4 py-2.5 text-right">Level IV (Now → Est. 27)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] bg-white">
                  {readSoftwareDevMetroImpact().map((row) => (
                    <tr key={row.fips} className="hover:bg-[var(--background-alt)]/50">
                      <td className="px-4 py-2.5">
                        <Link href={`/cities/${row.citySlug}`} prefetch={false} className="font-bold text-[var(--foreground)] hover:text-[var(--brand-primary)] hover:underline">
                          {row.sub}
                        </Link>
                        <p className="text-[10px] font-medium text-[var(--foreground-muted)]">{row.label}</p>
                      </td>
                      {[0, 1, 2, 3].map((idx) => (
                        <td key={idx} className="px-3 py-2.5 text-right font-mono whitespace-nowrap">
                          <span className="text-[var(--foreground-muted)]">${row.current[idx].toLocaleString()}</span>
                          <span className="mx-1 text-slate-300">→</span>
                          <span className="font-bold text-[var(--brand-primary)]">${row.projected[idx].toLocaleString()}</span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="text-[11px] font-medium text-[var(--foreground-muted)]">
            Related guides:{" "}
            <Link href="/faq" prefetch={false} className="font-bold text-[var(--brand-primary)] hover:underline">FY 2027 DHS Rule FAQ</Link>
            {" · "}
            <Link href="/soc/15-1252" prefetch={false} className="font-bold text-[var(--brand-primary)] hover:underline">SOC 15-1252 All States</Link>
            {" · "}
            <Link href="/states/ca" prefetch={false} className="font-bold text-[var(--brand-primary)] hover:underline">California</Link>
            {" · "}
            <Link href="/states/wa" prefetch={false} className="font-bold text-[var(--brand-primary)] hover:underline">Washington</Link>
            {" · "}
            <Link href="/states/tx" prefetch={false} className="font-bold text-[var(--brand-primary)] hover:underline">Texas</Link>
          </p>
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            faqJsonLd,
            buildBreadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "2027 H-1B Wage Rule", path: "/wage-rule-2027" },
            ]),
            buildTechArticleJsonLd({
              headline: "New 2027 H-1B Wage Levels & Feb 9 Rule",
              description:
                "Plain-English guide to the February 9, 2027 DOL H-1B prevailing wage percentile rule (34th–88th), Est. 2027 dollar examples, and March lottery impact.",
              path: "/wage-rule-2027",
              datePublished: "2026-12-15",
              dateModified: SITEMAP_LASTMOD.wageRule2027,
            }),
          ]),
        }}
      />

      <SiteFooter />
    </main>
  );
}
