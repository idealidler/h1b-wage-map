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
  WAGE_RULE_2027_TIMELINE,
  WAGE_RULE_2027_TLDR,
} from "@/lib/wageRule2027";

export const metadata: Metadata = {
  title: "All About the 2027 H-1B Wage Rule & March Lottery",
  description:
    "Plain-English guide to the February 9, 2027 DOL H-1B prevailing wage percentile rule (34th–88th), who it affects, and how it impacts the March 2027 weighted lottery.",
  alternates: {
    canonical: "/wage-rule-2027",
  },
  openGraph: {
    title: "All About the 2027 H-1B Wage Rule & March Lottery | H-1B Wage Map",
    description:
      "Plain-English breakdown of DOL FR Doc. 2026-25225 effective February 9, 2027 and its impact on March 2027 H-1B weighted lottery entries.",
    url: "https://www.wagelevelh1b.com/wage-rule-2027",
    type: "website",
  },
};

export default function WageRule2027Page() {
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

          <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-white">
            {WAGE_RULE_2027_PERCENTILES.map((row) => (
              <div
                key={row.level}
                className="flex flex-col gap-2.5 p-3.5 sm:grid sm:grid-cols-[150px_145px_minmax(0,1fr)_88px] sm:items-center sm:gap-4 sm:px-5 sm:py-4"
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

                <div className="flex items-center gap-2 font-mono text-sm">
                  <span className="font-semibold text-[var(--foreground-muted)]">{row.currentLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[var(--foreground-muted)]" aria-hidden="true" />
                  <span className="font-bold text-[var(--brand-primary)]">{row.newLabel}</span>
                  <span className="text-xs font-medium text-[var(--foreground-muted)]">percentile</span>
                </div>

                <div className="relative h-2.5 w-full rounded-full bg-slate-100" aria-hidden="true">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-[var(--brand-primary)]"
                    style={{ width: `${row.newValue}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-slate-300"
                    style={{ width: `${row.currentValue}%` }}
                  />
                </div>

                <span className="hidden justify-self-end rounded-md bg-[var(--brand-primary-muted)] px-2.5 py-1 font-mono text-xs font-bold text-[var(--brand-primary)] sm:inline-block">
                  +{row.pointJump} pts
                </span>
              </div>
            ))}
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

          <div className="flex flex-col gap-2.5 sm:flex-row sm:shrink-0">
            <Link href="/#wage-map-workspace" className="btn-primary gap-2 whitespace-nowrap text-sm">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Check Your Wage Level
            </Link>
            <Link href="/employers" className="btn-secondary gap-2 whitespace-nowrap text-sm">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              Find SOC by Employer
            </Link>
          </div>
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <SiteFooter />
    </main>
  );
}
