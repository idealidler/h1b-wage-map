import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, MapPin } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import { ALL_STATE_CODES, US_STATE_NAMES } from "@/lib/seoData";

export const metadata: Metadata = {
  title: "H-1B Prevailing Wages by State (2026–2027)",
  description:
    "Browse county-level H-1B prevailing wage thresholds (Levels I–IV) across all 50 U.S. states and Washington, D.C. using official DOL OFLC 2026–27 data.",
  alternates: { canonical: "/states" },
};

export default function StatesIndexPage() {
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
            <MapPin className="h-3.5 w-3.5 text-[var(--brand-primary)]" aria-hidden="true" />
            State Directory &middot; OFLC 07/2026–06/2027
          </div>
          <h1 className="text-3xl font-bold tracking-[-0.02em] text-[var(--foreground)] sm:text-4xl">
            H-1B Wage Levels by State
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] font-medium leading-7 text-[var(--foreground-muted)]">
            Select any U.S. state or Washington, D.C. to explore county prevailing wage thresholds and popular H-1B occupation medians.
          </p>
        </header>

        <section aria-label="U.S. states list" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
          {ALL_STATE_CODES.map((code) => (
            <Link
              key={code}
              href={`/states/${code.toLowerCase()}`}
              prefetch={false}
              className="group card-container flex items-center justify-between gap-2 px-4 py-3 transition-colors hover:border-[var(--brand-primary)]"
            >
              <span className="flex items-center gap-2.5">
                <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--foreground-muted)] group-hover:bg-[var(--brand-primary-muted)] group-hover:text-[var(--brand-primary)]">
                  {code}
                </span>
                <span className="text-sm font-bold text-[var(--foreground)] group-hover:text-[var(--brand-primary)]">
                  {US_STATE_NAMES[code]}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-[var(--foreground-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--brand-primary)]" aria-hidden="true" />
            </Link>
          ))}
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}
