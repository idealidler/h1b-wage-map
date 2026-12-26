import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Building2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import LcaSearch from "@/components/LcaSearch";

export const metadata: Metadata = {
  title: "H-1B Employer LCA Wage & SOC Lookup",
  description:
    "Search historical certified H-1B LCA filings (FY 2022–2026) by company name and job title to find the SOC code your employer filed, then check Level 1–4 county wage thresholds.",
  alternates: {
    canonical: "/employers",
  },
  openGraph: {
    title: "H-1B Employer LCA Wage & SOC Lookup | H-1B Wage Map",
    description:
      "Search your company name and job title in historical certified H-1B LCA filings to find your SOC code and check county wage levels.",
    url: "https://www.wagelevelh1b.com/employers",
    type: "website",
  },
};

export default function EmployersPage() {
  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 flex-grow flex flex-col gap-6 w-full">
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
            <Building2 className="h-3.5 w-3.5 text-[var(--brand-primary)]" aria-hidden="true" />
            Historical DOL LCA Filings (FY 2022–2026)
          </div>
          <h1 className="text-3xl font-bold tracking-[-0.02em] text-[var(--foreground)] sm:text-4xl">
            Find Your SOC Code by Employer
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] font-medium leading-7 text-[var(--foreground-muted)]">
            Search your company name and job title to see which official SOC code your employer used in past certified H-1B filings.
          </p>
        </header>

        <section
          aria-label="Employer LCA Search Workspace"
          className="rounded-[var(--radius-surface)] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5 shadow-[var(--shadow-surface)] sm:p-7"
        >
          <LcaSearch inputId="employers-page-search-input" />
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}
