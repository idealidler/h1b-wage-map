import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Briefcase } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import { TOP_SOCS } from "@/lib/seoData";

export const metadata: Metadata = {
  title: "Top 50 H-1B SOC Codes & Prevailing Wages (2026–2027)",
  description:
    "Explore the 50 most frequently sponsored H-1B SOC occupations by certified LCA volume, with state-by-state DOL OFLC 2026–27 wage medians.",
  alternates: { canonical: "/soc" },
};

export default function SocIndexPage() {
  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />

      <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-10 flex-grow flex flex-col gap-6">
        <header className="border-b border-[var(--border-subtle)] pb-6">
          <Link
            href="/"
            prefetch={false}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--brand-primary)] hover:underline mb-3"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Wage Map
          </Link>
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--foreground-muted)] mb-2">
            <Briefcase className="h-3.5 w-3.5 text-[var(--brand-primary)]" aria-hidden="true" />
            Ranked by Certified LCA Filings (FY 2022–2026 Q3)
          </div>
          <h1 className="text-3xl font-bold tracking-[-0.02em] text-[var(--foreground)] sm:text-4xl">
            Top 50 H-1B SOC Occupations
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] font-medium leading-7 text-[var(--foreground-muted)]">
            Browse national and state-level prevailing wage benchmarks for the 50 most commonly filed H-1B occupation codes.
          </p>
        </header>

        <section aria-label="Top 50 SOC occupations" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {TOP_SOCS.map((item, idx) => (
            <Link
              key={item.soc}
              href={`/soc/${item.soc}`}
              prefetch={false}
              className="group card-container flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:border-[var(--brand-primary)]"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-bold text-[var(--foreground-muted)]">
                    #{idx + 1}
                  </span>
                  <span className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--brand-primary)]">
                    {item.soc}.00
                  </span>
                </div>
                <p className="mt-1 truncate text-sm font-bold text-[var(--foreground)] group-hover:text-[var(--brand-primary)]">
                  {item.title}
                </p>
                <p className="text-[11px] font-medium text-[var(--foreground-muted)]">
                  {item.filings.toLocaleString()} certified LCA filings
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[var(--foreground-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--brand-primary)]" aria-hidden="true" />
            </Link>
          ))}
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}
