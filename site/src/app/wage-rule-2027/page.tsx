import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import Link from "next/link";
import {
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
import Breadcrumbs from "@/components/Breadcrumbs";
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
import { WAGE_LEVEL_TOKENS, type WageLevelNumber } from "@/lib/designTokens";

function getLevelBadgeClass(label: string): { levelNum: WageLevelNumber; badgeClass: string } {
  if (label.includes("IV")) return { levelNum: 4, badgeClass: "badge-l4" };
  if (label.includes("III")) return { levelNum: 3, badgeClass: "badge-l3" };
  if (label.includes("II")) return { levelNum: 2, badgeClass: "badge-l2" };
  return { levelNum: 1, badgeClass: "badge-l1" };
}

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

      <div className="page-container-narrow py-6 sm:py-10 flex-grow flex flex-col gap-6 sm:gap-8">
        {/* Hero & 10-Second TL;DR */}
        <header className="space-y-5 border-b border-border pb-6 sm:pb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "2027 H-1B Wage Rule" }]} />

            <span className="badge badge-primary py-1 px-2.5">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              Final DOL rule · Effective Feb 9, 2027
            </span>
          </div>

          <div className="space-y-2.5">
            <h1 className="type-h1">
              All About the New 2027 H-1B Wage Rule for the March Lottery
            </h1>
            <p className="max-w-3xl type-body text-text-muted">
              Starting <strong className="font-semibold text-text-primary">February 9, 2027</strong>, the U.S. Department of Labor is raising prevailing wage cutoffs across all four H-1B wage levels. Here is what changes in simple words—focused strictly on H-1B filings and the March 2027 lottery.
            </p>
          </div>

          {/* 10-Second TL;DR */}
          <div className="card-container border-l-4 border-l-brand-primary p-4 sm:p-5">
            <p className="type-eyebrow">
              10-Second Summary
            </p>
            <ul className="mt-2.5 space-y-2 type-body-sm text-text-muted">
              {WAGE_RULE_2027_TLDR.map((item) => (
                <li key={item.label} className="flex items-start gap-2.5">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-primary"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-semibold text-text-primary">{item.label}:</strong> {item.text}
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
                  <span className="type-caption font-semibold text-brand-primary tabular-nums">{step.date}</span>
                  <span className="badge badge-neutral tabular-nums">
                    0{index + 1}
                  </span>
                </div>
                <h2 className="type-h4">{step.title}</h2>
                <p className="type-caption font-normal leading-relaxed text-text-muted">{step.detail}</p>
              </div>
            ))}
          </div>
        </header>

        {/* Visual Percentile Shift Comparison */}
        <section aria-labelledby="percentile-shift-heading" className="card-container p-4 sm:p-6 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="type-eyebrow">
                What Changed in the DOL Formula
              </p>
              <h2 id="percentile-shift-heading" className="mt-1 type-h2">
                Prevailing Wage Percentile Shift (Levels I–IV)
              </h2>
              <p className="mt-1 type-body-sm text-text-muted">
                DOL sets Level I and Level IV on local BLS wage surveys and splits Level II and III evenly in between. Raising the anchors from 17th–67th to 34th–88th shifts every cutoff higher.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3 type-caption font-semibold text-text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-border-strong" aria-hidden="true" />
                Current
              </span>
              <span className="inline-flex items-center gap-1.5 text-text-primary">
                <span className="h-2.5 w-2.5 rounded-xs bg-brand-primary" aria-hidden="true" />
                Feb 9, 2027
              </span>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-bg-surface">
            {/* Scale Header (0th to 100th percentile reference) */}
            <div className="hidden sm:grid sm:grid-cols-[148px_190px_minmax(0,1fr)_84px] sm:items-center sm:gap-5 border-b border-border bg-bg-subtle px-5 py-2 table-header-row">
              <span>Wage Tier</span>
              <span>Percentile Shift</span>
              <div className="flex items-center justify-between tabular-nums">
                <span>0th</span>
                <span>25th</span>
                <span className="text-text-primary">50th (Median)</span>
                <span>75th</span>
                <span>100th</span>
              </div>
              <span className="text-right">Increase</span>
            </div>

            <div className="divide-y divide-border">
              {WAGE_RULE_2027_PERCENTILES.map((row) => {
                const { levelNum, badgeClass } = getLevelBadgeClass(row.level);
                const token = WAGE_LEVEL_TOKENS[levelNum];
                return (
                  <div
                    key={row.level}
                    className="flex flex-col gap-3 p-3.5 sm:grid sm:grid-cols-[148px_190px_minmax(0,1fr)_84px] sm:items-center sm:gap-5 sm:px-5 sm:py-4"
                  >
                    <div className="flex items-center justify-between sm:block">
                      <div className="space-y-1">
                        <span className={`badge ${badgeClass}`}>
                          <span className="h-2 w-2 rounded-xs shrink-0" style={{ backgroundColor: token.graphic }} aria-hidden="true" />
                          {row.level}
                        </span>
                        <p className="type-caption text-text-muted">{row.lotteryWeight}</p>
                      </div>
                      <span className="badge badge-primary tabular-nums sm:hidden">
                        +{row.pointJump} pts
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 whitespace-nowrap tabular-nums text-xs sm:text-sm">
                      <span className="font-semibold text-text-muted">{row.currentLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-text-muted" aria-hidden="true" />
                      <span className="font-semibold text-brand-primary">{row.newLabel}</span>
                      <span className="type-caption font-normal text-text-muted">
                        percentile
                      </span>
                    </div>

                    {/* Dual Comparison Bars with 50th-percentile guide line */}
                    <div className="relative space-y-1.5" aria-hidden="true">
                      <div
                        className="pointer-events-none absolute inset-y-0 left-1/2 z-10 border-l border-dashed border-border-strong"
                      />
                      <div className="flex items-center gap-2">
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-bg-subtle">
                          <div
                            className="h-full rounded-full bg-text-muted"
                            style={{ width: `${row.currentValue}%` }}
                          />
                        </div>
                        <span className="w-9 text-right tabular-nums type-caption font-semibold text-text-muted sm:hidden">
                          {row.currentLabel}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-bg-subtle">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${row.newValue}%`, backgroundColor: token.fill }}
                          />
                        </div>
                        <span className="w-9 text-right tabular-nums type-caption font-semibold text-brand-primary sm:hidden">
                          {row.newLabel}
                        </span>
                      </div>
                    </div>

                    <span className="hidden justify-self-end badge badge-primary tabular-nums sm:inline-flex">
                      +{row.pointJump} pts
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Practical Rule of Thumb Card */}
          <div className="card-info p-4 space-y-3">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="type-eyebrow">
                  Rule of Thumb · Rough Estimate Only
                </p>
                <h3 className="text-base sm:text-lg font-semibold tracking-[-0.015em] text-text-primary">
                  How to estimate future 2027 levels using today&apos;s Wage Map
                </h3>
              </div>
              <span className="self-start badge badge-neutral bg-bg-surface sm:self-auto">
                Not official 2027 numbers
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {WAGE_RULE_2027_RULE_OF_THUMB.map((tip) => {
                const { badgeClass } = getLevelBadgeClass(tip.future);
                return (
                  <div
                    key={tip.future}
                    className="rounded-xl border border-brand-primary-border bg-bg-surface px-3.5 py-2.5 shadow-[var(--shadow-xs)]"
                  >
                    <span className={`badge ${badgeClass}`}>{tip.future}</span>
                    <p className="mt-1.5 type-caption font-semibold text-text-primary">{tip.estimate}</p>
                    <p className="mt-0.5 type-caption font-normal leading-snug text-text-muted">
                      {tip.note}
                    </p>
                  </div>
                );
              })}
            </div>

            <p className="type-caption font-normal leading-relaxed text-text-secondary">
              <strong className="font-semibold text-text-primary">Estimate tip:</strong> Check your role on the map today—if your salary clears <strong className="text-text-primary">Level III</strong> today, it gives you a rough ballpark around future <strong className="text-text-primary">Level II</strong> until DOL publishes official February 2027 dollar tables.
            </p>
          </div>

          <p className="alert alert-warning">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning-text" aria-hidden="true" />
            <span>
              <strong className="font-semibold">Important clarification:</strong> {WAGE_RULE_2027_DISCLAIMER}
            </span>
          </p>
        </section>

        {/* Two-Column Practical Guide */}
        <section aria-label="Who this H-1B rule affects" className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="card-container border-t-4 border-t-brand-primary p-5 space-y-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-brand-primary" aria-hidden="true" />
              <h2 className="type-h4">Who This Affects (On/After Feb 9, 2027)</h2>
            </div>
            <ul className="space-y-2.5 type-body-sm text-text-muted">
              {WAGE_RULE_2027_AFFECTED.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-primary"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card-container border-t-4 border-t-success p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-success-text" aria-hidden="true" />
              <h2 className="type-h4">Who Is Not Retroactively Affected</h2>
            </div>
            <ul className="space-y-2.5 type-body-sm text-text-muted">
              {WAGE_RULE_2027_NOT_AFFECTED.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-text" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* March 2027 Weighted Lottery Connection */}
        <section aria-labelledby="march-lottery-heading" className="card-container p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="hidden rounded-xl border border-brand-primary-border bg-brand-primary-muted p-2.5 sm:block">
              <Layers className="h-5 w-5 text-brand-primary" aria-hidden="true" />
            </div>
            <div>
              <p className="type-eyebrow">
                Weighted Selection Connection
              </p>
              <h2 id="march-lottery-heading" className="mt-1 type-h2">
                What This Means for the March 2027 H-1B Lottery
              </h2>
              <p className="mt-1.5 type-body-sm text-text-muted">
                Because USCIS assigns weighted lottery entries based on your OEWS wage level (Level IV = 4×, Level III = 3×, Level II = 2×, Level I = 1×), raising DOL&apos;s wage thresholds right before March 2027 registration directly impacts lottery weighting:
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
            {[
              { step: "1. Your Offer", text: "Offered annual base salary, SOC role, and work county" },
              { step: "2. New Cutoff", text: "Compared against DOL's raised 34th–88th percentile floors" },
              { step: "3. Wage Tier", text: "Same salary could qualify for a lower Level (I–IV)" },
              { step: "4. Lottery Entries", text: "Fewer weighted entries (1×–4×) unless pay clears higher tier" },
            ].map((box) => (
              <div
                key={box.step}
                className="rounded-xl border border-border bg-bg-main px-3.5 py-3"
              >
                <p className="type-caption font-semibold text-brand-primary tabular-nums">{box.step}</p>
                <p className="mt-1 type-caption font-normal leading-snug text-text-primary">{box.text}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 type-caption font-semibold">
            <Link
              href="/lottery-odds-simulator"
              prefetch={false}
              className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 text-brand-primary hover:underline"
            >
              Simulate Weighted Odds &amp; Pool Compression
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <span className="text-text-muted" aria-hidden="true">·</span>
            <Link
              href="/faq"
              prefetch={false}
              className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 text-brand-primary hover:underline"
            >
              Read Weighted H-1B Lottery FAQ
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <span className="text-text-muted" aria-hidden="true">·</span>
            <a
              href={WAGE_RULE_2027_FEDERAL_REGISTER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 text-text-muted hover:text-text-primary hover:underline"
            >
              Official DOL Rule (FR Doc. 2026-25225)
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* Current Website Wage Data Notice */}
        <section
          aria-labelledby="current-data-notice-heading"
          className="card-container bg-bg-subtle p-5 space-y-2.5"
        >
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-text-primary" aria-hidden="true" />
            <h2 id="current-data-notice-heading" className="type-h4">
              {WAGE_RULE_2027_DATA_NOTICE.heading}
            </h2>
          </div>
          <div className="space-y-2 type-body-sm text-text-secondary">
            <p>{WAGE_RULE_2027_DATA_NOTICE.intro}</p>
            <p>
              {WAGE_RULE_2027_DATA_NOTICE.effectiveDateLead}
              <strong className="font-semibold text-text-primary">
                {WAGE_RULE_2027_DATA_NOTICE.effectiveDateHighlight}
              </strong>
              {WAGE_RULE_2027_DATA_NOTICE.effectiveDateTail}
            </p>
            <p>{WAGE_RULE_2027_DATA_NOTICE.interimNote}</p>
            <p className="flex items-start gap-2 rounded-xl border border-border bg-bg-surface px-3.5 py-2.5 text-text-primary">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
              <span>
                <strong className="font-semibold">{WAGE_RULE_2027_DATA_NOTICE.caveatLabel}</strong>{" "}
                {WAGE_RULE_2027_DATA_NOTICE.caveatBody}
              </span>
            </p>
          </div>
        </section>

        {/* Mathematical Model & Estimated Dataset Methodology */}
        <section
          aria-labelledby="projection-model-heading"
          className="card-container border-l-4 border-l-brand-primary p-5 sm:p-6 space-y-3"
        >
          <div className="space-y-1">
            <p className="type-eyebrow">
              Map Estimate Methodology
            </p>
            <h2 id="projection-model-heading" className="type-h2">
              How Our &ldquo;Est. Feb 2027&rdquo; Wage Dataset Is Modeled
            </h2>
            <p className="type-body-sm text-text-muted">
              <strong className="text-text-primary">In plain English:</strong> Until DOL publishes official February 2027 dollar tables, we estimate how each county&apos;s wage cutoffs shift by reconstructing its local pay curve from today&apos;s 2026–27 numbers. Technically, H1B Wage Map generates a parallel estimated dataset across all {stats.socCount.toLocaleString()} SOC codes and {stats.totalRecordsLabel} occupation-county records ({stats.validRecordsLabel} valid records, {stats.tuplesSolved.toLocaleString()} unique wage tuples inverted) using a truncated log-normal inversion:
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-bg-main px-3.5 py-3">
              <p className="type-caption font-semibold text-brand-primary tabular-nums">1. Invert 2026–27 OEWS</p>
              <p className="mt-1 type-caption font-normal leading-snug text-text-primary">
                Recovers each county-role&apos;s log-normal shape (μ, σ) from DOL&apos;s lower-third mean (L1) and upper-two-thirds mean (L4).
              </p>
            </div>
            <div className="rounded-xl border border-border bg-bg-main px-3.5 py-3">
              <p className="type-caption font-semibold text-brand-primary tabular-nums">2. Apply 34th / 88th Floors</p>
              <p className="mt-1 type-caption font-normal leading-snug text-text-primary">
                Computes projected Level I at the 34th percentile and Level IV at the 88th percentile per FR Doc. 2026-25225.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-bg-main px-3.5 py-3">
              <p className="type-caption font-semibold text-brand-primary tabular-nums">3. INA Equal Thirds</p>
              <p className="mt-1 type-caption font-normal leading-snug text-text-primary">
                Splits the new spread evenly into Level II (~52nd) and Level III (~70th) using the statutory INA § 212(p)(4) formula.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {stats.tiers.map((stat) => {
              const { badgeClass } = getLevelBadgeClass(stat.tier);
              return (
                <div
                  key={stat.tier}
                  className="card-metric text-center"
                >
                  <span className={`badge ${badgeClass}`}>Median {stat.tier}</span>
                  <p className="mt-1.5 type-stat text-brand-primary">{stat.delta}</p>
                  <p className="mt-0.5 type-caption font-normal text-text-muted tabular-nums">{stat.range}</p>
                </div>
              );
            })}
          </div>

          <p className="type-caption font-normal leading-relaxed text-text-muted">
            <strong className="font-semibold text-text-primary">Caveat:</strong> Real BLS/OFLC microdata can differ slightly from a log-normal curve in heavily clustered pay bands, blank territories without published OEWS county data (including Puerto Rico, FIPS 72xxx) cannot be projected, and DHS&apos;s baseline per-tier lottery percentages (~61% / ~46% / ~30% / ~15%) will shift in FY 2028 based on total registrations and how employers adjust offered pay.
          </p>
        </section>

        {/* New Tools Available on H1B Wage Map */}
        <section aria-labelledby="tools-for-2027-heading" className="card-container p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <p className="type-eyebrow">
              Built Into the Site Today
            </p>
            <h2 id="tools-for-2027-heading" className="type-h2">
              Tools You Can Use Right Now to Model 2027 Scenarios
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-bg-main p-4 space-y-1.5">
              <div className="flex items-center gap-2 type-h4">
                <Layers className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                Current vs. Est. Feb 2027 Toggle
              </div>
              <p className="type-caption font-normal leading-relaxed text-text-muted">
                Flip the map between active 2026–27 cutoffs and modeled Feb 2027 floors. Selecting any county shows the tier shift, odds change, and extra salary needed to hold your current tier.
              </p>
            </div>

            <div className="rounded-xl border border-border bg-bg-main p-4 space-y-1.5">
              <div className="flex items-center gap-2 type-h4">
                <TrendingUp className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                National County Impact Strip
              </div>
              <p className="type-caption font-normal leading-relaxed text-text-muted">
                Below the map, see how many of the {stats.countiesPerSoc.toLocaleString()} unweighted U.S. counties hold tier, drop 1 tier, drop 2+ tiers, or fall below estimated Level I at your base pay.
              </p>
            </div>

            <div className="rounded-xl border border-border bg-bg-main p-4 space-y-1.5">
              <div className="flex items-center gap-2 type-h4">
                <Pin className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                Multi-Location Compare &amp; CSV Export
              </div>
              <p className="type-caption font-normal leading-relaxed text-text-muted">
                Pin up to 4 counties side by side, enter an optional salary range minimum, automatically see DHS&apos;s lowest qualifying tier and limiting worksite, and export results to CSV.
              </p>
            </div>

            <div className="rounded-xl border border-border bg-bg-main p-4 space-y-1.5">
              <div className="flex items-center gap-2 type-h4">
                <Compass className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                State Guides, Top 50 SOCs &amp; Deep Links
              </div>
              <p className="type-caption font-normal leading-relaxed text-text-muted">
                Toggle Annual or Hourly pay (2,080 hrs/yr), browse{" "}
                <Link href="/states" prefetch={false} className="font-semibold text-brand-primary hover:underline">
                  50 states + D.C.
                </Link>{" "}
                or the{" "}
                <Link href="/soc" prefetch={false} className="font-semibold text-brand-primary hover:underline">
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
            <h2 id="wage-rule-faq-heading" className="type-h2">
              Practical H-1B Questions Answered
            </h2>
          </div>
          <div className="card-container overflow-hidden">
            <FaqAccordion items={WAGE_RULE_2027_FAQ} />
          </div>
        </section>

        {/* Bottom Action Card */}
        <section
          aria-label="Check your H-1B wage level tools"
          className="card-info p-5 sm:p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
        >
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 type-eyebrow">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Next Step
            </span>
            <h2 className="type-h3">
              Check how your current offer compares across U.S. counties
            </h2>
            <p className="type-body-sm text-text-secondary">
              Use the Wage Map as your current baseline, or look up which SOC code your employer filed previously.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:shrink-0">
            <Link href="/?mode=projected2027#wage-map-section" prefetch={false} className="btn-primary whitespace-nowrap">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Open Est. Feb 2027 Map
            </Link>
            <Link href="/employers" prefetch={false} className="btn-secondary whitespace-nowrap">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              Find SOC by Employer
            </Link>
          </div>
        </section>

        {/* Build-time Real Metro Impact Table (SOC 15-1252) */}
        <section aria-labelledby="metro-impact-heading" className="space-y-3">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="metro-impact-heading" className="type-h2">
                Example Dollar Impact: Software Developers (SOC 15-1252)
              </h2>
              <p className="type-caption font-normal text-text-muted">
                Active 2026–27 DOL OFLC thresholds vs. modeled Est. Feb 2027 projections across 5 major counties.
              </p>
            </div>
            <Link href="/wage-levels-explained" prefetch={false} className="type-caption font-semibold text-brand-primary hover:underline whitespace-nowrap">
              Full Level 1–4 guide
            </Link>
          </div>
          <p className="type-caption sm:hidden">
            Scroll sideways to compare active 2026–27 vs. Est. Feb 2027 cutoffs
          </p>
          <div className="card-container overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] border-collapse text-left">
                <thead>
                  <tr className="table-header-row">
                    <th className="px-4 py-2.5">Metro / County</th>
                    <th className="px-3 py-2.5 text-right">
                      <span className="badge badge-l1 normal-case tracking-normal">Level I</span>
                    </th>
                    <th className="px-3 py-2.5 text-right">
                      <span className="badge badge-l2 normal-case tracking-normal">Level II</span>
                    </th>
                    <th className="px-3 py-2.5 text-right">
                      <span className="badge badge-l3 normal-case tracking-normal">Level III</span>
                    </th>
                    <th className="px-4 py-2.5 text-right">
                      <span className="badge badge-l4 normal-case tracking-normal">Level IV</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-bg-surface">
                  {readSoftwareDevMetroImpact().map((row) => (
                    <tr key={row.fips} className="hover:bg-bg-main transition-colors">
                      <td className="table-cell">
                        <Link href={`/cities/${row.citySlug}`} prefetch={false} className="font-semibold text-text-primary hover:text-brand-primary hover:underline">
                          {row.sub}
                        </Link>
                        <p className="type-caption font-normal text-text-muted">{row.label}</p>
                      </td>
                      {[0, 1, 2, 3].map((idx) => (
                        <td key={idx} className="table-cell px-3 text-right tabular-nums whitespace-nowrap">
                          <span className="text-text-muted">${row.current[idx].toLocaleString()}</span>
                          <span className="mx-1 text-text-muted" aria-hidden="true">→</span>
                          <span className="font-semibold text-brand-primary">${row.projected[idx].toLocaleString()}</span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-border bg-bg-main px-4 py-2 type-caption font-normal text-text-muted">
              Values show active 2026–27 threshold → Est. Feb 2027 projected threshold.
            </p>
          </div>
          <p className="type-caption font-normal text-text-muted">
            Related guides:{" "}
            <Link href="/faq" prefetch={false} className="font-semibold text-brand-primary hover:underline">FY 2027 DHS Rule FAQ</Link>
            {" · "}
            <Link href="/soc/15-1252" prefetch={false} className="font-semibold text-brand-primary hover:underline">SOC 15-1252 All States</Link>
            {" · "}
            <Link href="/states/ca" prefetch={false} className="font-semibold text-brand-primary hover:underline">California</Link>
            {" · "}
            <Link href="/states/wa" prefetch={false} className="font-semibold text-brand-primary hover:underline">Washington</Link>
            {" · "}
            <Link href="/states/tx" prefetch={false} className="font-semibold text-brand-primary hover:underline">Texas</Link>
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
