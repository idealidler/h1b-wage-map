import type { Metadata } from "next";
import Link from "next/link";
import { Building2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import Breadcrumbs from "@/components/Breadcrumbs";
import LcaSearch from "@/components/LcaSearch";
import ShareLinkButton from "@/components/ShareLinkButton";
import { buildPageMetadata } from "@/lib/seoMetadata";
import { JOB_TITLE_SOC_TABLE } from "@/lib/seoContent";
import { buildBreadcrumbJsonLd, buildDatasetJsonLd } from "@/lib/seoSchemas";

export const metadata: Metadata = buildPageMetadata({
  title: "H-1B Employer LCA & SOC Lookup (FY22–26)",
  description:
    "Search certified H-1B LCA filings by company & job title to find the exact SOC code employers used, then check Level 1–4 county prevailing wages.",
  path: "/employers",
});

export default function EmployersPage() {
  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 flex-grow flex flex-col gap-6 w-full">
        <header className="border-b border-[var(--border-subtle)] pb-6 space-y-3">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Employer SOC Lookup" }]} />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--brand-primary)] mb-1.5">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                Historical DOL LCA filings (FY 2022–2026 Q3)
              </div>
              <h1 className="text-3xl font-bold tracking-[-0.025em] text-[var(--foreground)] sm:text-4xl">
                Find Your SOC Code by Employer
              </h1>
              <p className="mt-2 max-w-2xl text-[15px] font-medium leading-7 text-[var(--foreground-muted)]">
                Search your company name and job title to see which official SOC code your employer used in past certified H-1B filings.
              </p>
            </div>
            <ShareLinkButton />
          </div>
        </header>

        <section
          aria-label="Employer LCA Search Workspace"
          className="rounded-[var(--radius-surface)] border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5 shadow-[var(--shadow-surface)] sm:p-7"
        >
          <LcaSearch inputId="employers-page-search-input" />
        </section>

        {/* How to Find Your H-1B SOC Code */}
        <section aria-labelledby="find-soc-guide-heading" className="card-container p-5 sm:p-7 space-y-5">
          <div>
            <h2 id="find-soc-guide-heading" className="text-xl font-bold tracking-tight text-[var(--foreground)]">
              How to Find Your H-1B SOC Code (4 Steps)
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm font-medium leading-relaxed text-[var(--foreground-muted)]">
              Note: This search shows <strong>historical certified LCA filings (FY 2022–2026 Q3)</strong> to reveal which SOC codes employers used. Filing counts reflect certified LCA applications (one LCA may cover multiple positions). Always verify active dollar thresholds against official DOL OFLC 2026–27 wage tables on the{" "}
              <Link href="/" prefetch={false} className="font-bold text-[var(--brand-primary)] hover:underline">
                H-1B Wage Map
              </Link>
              .
            </p>
          </div>
          <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs sm:text-sm">
            {[
              { step: "01", title: "Check Form ETA-9035 (LCA)", desc: "If you already hold H-1B status or have a certified LCA, Section B lists the exact SOC code and wage level filed." },
              { step: "02", title: "Search your employer above", desc: "Type your company name and filter by job title to see which SOC codes were certified most often in FY 2022–2026." },
              { step: "03", title: "Match O*NET duties, not title", desc: "Internal titles (e.g., Member of Technical Staff) vary by company. Match actual day-to-day duties against BLS/O*NET descriptions." },
              { step: "04", title: "Confirm thresholds on FLAG / Map", desc: "Open the matched SOC code on our county map or verify on official DOL FLAG Wage Search before making filing decisions." },
            ].map((item) => (
              <li key={item.step} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--background-alt)] p-4">
                <p className="font-mono text-[11px] font-bold text-[var(--brand-primary)]">STEP {item.step}</p>
                <p className="mt-1 font-bold text-[var(--foreground)]">{item.title}</p>
                <p className="mt-1 text-xs font-medium leading-relaxed text-[var(--foreground-muted)]">{item.desc}</p>
              </li>
            ))}
          </ol>

          <div className="space-y-2.5 pt-2">
            <h3 className="text-sm font-bold text-[var(--foreground)]">Common Job Titles &rarr; Typical H-1B SOC Codes</h3>
            <p className="text-[11px] font-medium text-[var(--foreground-muted)] sm:hidden">
              Scroll sideways to view SOC codes, BLS names, and notes
            </p>
            <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
              <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                <thead>
                  <tr className="table-header-row">
                    <th className="px-4 py-2.5">Common job title</th>
                    <th className="px-3 py-2.5">Typical SOC</th>
                    <th className="px-3 py-2.5">BLS occupation name</th>
                    <th className="px-4 py-2.5">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] bg-white">
                  {JOB_TITLE_SOC_TABLE.map((row) => (
                    <tr key={row.title} className="hover:bg-[var(--background-alt)]/50">
                      <td className="px-4 py-2 font-bold text-[var(--foreground)]">{row.title}</td>
                      <td className="px-3 py-2 font-mono font-bold">
                        <Link href={`/soc/${row.soc}`} prefetch={false} className="text-[var(--brand-primary)] hover:underline">
                          {row.soc}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-[var(--foreground)]">{row.blsName}</td>
                      <td className="px-4 py-2 text-[var(--foreground-muted)]">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            buildBreadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Employer LCA & SOC Lookup", path: "/employers" },
            ]),
            buildDatasetJsonLd({
              name: "DOL Certified H-1B LCA Disclosure Filings (FY 2022–2026 Q3)",
              description:
                "Historical certified H-1B Labor Condition Application (LCA) filings aggregated by employer, job title, year, and SOC code for occupation lookup.",
              path: "/employers",
              temporalCoverage: "2021-10-01/2026-06-30",
            }),
          ]),
        }}
      />

      <SiteFooter />
    </main>
  );
}
