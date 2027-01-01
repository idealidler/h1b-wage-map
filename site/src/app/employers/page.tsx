import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Building2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import Breadcrumbs from "@/components/Breadcrumbs";
import LcaSearch from "@/components/LcaSearch";
import ShareLinkButton from "@/components/ShareLinkButton";
import { buildPageMetadata } from "@/lib/seoMetadata";
import { JOB_TITLE_SOC_TABLE } from "@/lib/seoContent";
import { buildBreadcrumbJsonLd, buildDatasetJsonLd } from "@/lib/seoSchemas";
import { formatUsd, getEmployerIndex, getEmployerManifest } from "@/lib/employers";

export const metadata: Metadata = buildPageMetadata({
  title: "H-1B Employer LCA & SOC Lookup (FY22–26)",
  description:
    "Search certified H-1B LCA filings by company & job title to find the exact SOC code employers used, then check Level 1–4 county prevailing wages.",
  path: "/employers",
});

export default function EmployersPage() {
  const topEmployers = getEmployerIndex().slice(0, 24);
  const manifest = getEmployerManifest();

  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />

      <div className="page-container-narrow py-8 sm:py-10 flex-grow flex flex-col gap-6">
        <header className="border-b border-border pb-6 space-y-3">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Employer SOC Lookup" }]} />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex items-center gap-2 type-caption font-semibold text-brand-primary mb-1.5">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                Historical DOL LCA filings (FY 2022–2026 Q3)
              </div>
              <h1 className="type-h1">
                Find Your SOC Code by Employer
              </h1>
              <p className="mt-2 max-w-2xl type-body text-text-muted">
                Search your company name and job title to see which official SOC code your employer used in past certified H-1B filings.
              </p>
            </div>
            <ShareLinkButton />
          </div>
        </header>

        <section
          aria-label="Employer LCA Search Workspace"
          className="card-container p-5 sm:p-7"
        >
          <LcaSearch inputId="employers-page-search-input" />
        </section>

        {/* Top Employer Wage Intelligence Profiles */}
        {topEmployers.length > 0 && (
          <section aria-labelledby="top-employer-profiles-heading" className="card-container p-5 sm:p-7 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="type-eyebrow">New · Programmatic Wage Intelligence</p>
                <h2 id="top-employer-profiles-heading" className="mt-1 type-h2">
                  Top H-1B Employer Wage Profiles
                </h2>
                <p className="mt-1 type-body-sm text-text-secondary">
                  Explore Wage Level I–IV distributions, offered base pay ranges, private survey usage, third-party placement, and modeled Feb 9, 2027 exposure across the top{" "}
                  {manifest ? manifest.topNExported.toLocaleString("en-US") : "1,000"} H-1B sponsors ({manifest?.periodLabel ?? "FY 2024 – FY 2026 Q3"}).
                </p>
              </div>
              <Link
                href="/employers/directory"
                prefetch={false}
                className="btn-primary btn-sm whitespace-nowrap self-start sm:self-auto"
              >
                Browse All {manifest ? manifest.topNExported.toLocaleString("en-US") : "1,000"}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {topEmployers.map((emp) => (
                <Link
                  key={emp.slug}
                  href={`/employers/${emp.slug}`}
                  prefetch={false}
                  className="group rounded-[var(--radius-lg)] border border-border bg-bg-main p-3.5 transition-colors hover:border-brand-primary flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="type-caption type-numeric text-text-muted">
                      #{emp.rank} · {emp.certified.toLocaleString("en-US")} LCAs
                    </p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-text-primary group-hover:text-brand-primary">
                      {emp.name}
                    </p>
                    <p className="mt-1 text-xs type-numeric text-text-secondary">
                      Median {formatUsd(emp.medianSalary)} · Est. 27 &lt;L1:{" "}
                      <span className="font-semibold text-text-primary">
                        {emp.modeledCount > 0 ? `${emp.belowEst2027L1Pct}%` : "—"}
                      </span>
                    </p>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand-primary"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* How to Find Your H-1B SOC Code */}
        <section aria-labelledby="find-soc-guide-heading" className="card-container p-5 sm:p-7 space-y-5">
          <div>
            <h2 id="find-soc-guide-heading" className="type-h2">
              How to Find Your H-1B SOC Code (4 Steps)
            </h2>
            <p className="mt-1.5 type-body-sm text-text-muted">
              Note: This search shows <strong className="text-text-primary">historical certified LCA filings (FY 2022–2026 Q3)</strong> to reveal which SOC codes employers used. Filing counts reflect certified LCA applications (one LCA may cover multiple positions). Always verify active dollar thresholds against official DOL OFLC 2026–27 wage tables on the{" "}
              <Link href="/" prefetch={false} className="font-semibold text-brand-primary hover:underline">
                H-1B Wage Map
              </Link>
              .
            </p>
          </div>
          <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { step: "01", title: "Check Form ETA-9035 (LCA)", desc: "If you already hold H-1B status or have a certified LCA, Section B lists the exact SOC code and wage level filed." },
              { step: "02", title: "Search your employer above", desc: "Type your company name and filter by job title to see which SOC codes were certified most often in FY 2022–2026." },
              { step: "03", title: "Match O*NET duties, not title", desc: "Internal titles (e.g., Member of Technical Staff) vary by company. Match actual day-to-day duties against BLS/O*NET descriptions." },
              { step: "04", title: "Confirm thresholds on FLAG / Map", desc: "Open the matched SOC code on our county map or verify on official DOL FLAG Wage Search before making filing decisions." },
            ].map((item) => (
              <li key={item.step} className="rounded-xl border border-border bg-bg-main p-4">
                <p className="type-eyebrow tabular-nums">STEP {item.step}</p>
                <p className="mt-1 type-h4">{item.title}</p>
                <p className="mt-1 type-body-sm text-text-muted">{item.desc}</p>
              </li>
            ))}
          </ol>

          <div className="space-y-2.5 pt-2">
            <h3 className="type-h4">Common Job Titles → Typical H-1B SOC Codes</h3>
            <p className="type-caption sm:hidden">
              Scroll sideways to view SOC codes, BLS names, and notes
            </p>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[540px] border-collapse text-left">
                <thead>
                  <tr className="table-header-row">
                    <th className="px-4 py-2.5">Common job title</th>
                    <th className="px-3 py-2.5">Typical SOC</th>
                    <th className="px-3 py-2.5">BLS occupation name</th>
                    <th className="px-4 py-2.5">Notes</th>
                  </tr>
                </thead>
                <tbody className="bg-bg-surface">
                  {JOB_TITLE_SOC_TABLE.map((row) => (
                    <tr key={row.title} className="hover:bg-bg-main transition-colors">
                      <td className="table-cell font-semibold text-text-primary">{row.title}</td>
                      <td className="table-cell px-3 tabular-nums font-semibold">
                        <Link href={`/soc/${row.soc}`} prefetch={false} className="text-brand-primary hover:underline">
                          {row.soc}
                        </Link>
                      </td>
                      <td className="table-cell px-3 text-text-secondary">{row.blsName}</td>
                      <td className="table-cell text-text-muted">{row.note}</td>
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
              { name: "Employer SOC Lookup", path: "/employers" },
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
