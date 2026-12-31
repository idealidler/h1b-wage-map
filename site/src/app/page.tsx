import fs from "fs";
import path from "path";
import Link from "next/link";
import { ArrowRight, Briefcase, Database, ExternalLink, FileCheck2, MapPin, TrendingUp } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import WageRuleTopBanner from "@/components/WageRuleTopBanner";
import ShareLinkButton from "@/components/ShareLinkButton";
import WageWorkspace from "@/components/WageWorkspace";
import { buildDatasetJsonLd, buildHomepageSoftwareAppJsonLd } from "@/lib/seoSchemas";
import { WAGE_LEVEL_TOKENS } from "@/lib/designTokens";

const FR_RULE_URL =
  "https://www.federalregister.gov/documents/2025/12/29/2025-23853/weighted-selection-process-for-registrants-and-petitioners-seeking-to-file-cap-subject-h-1b";
const FR_PROBABILITY_IMAGE_URL =
  "https://img.federalregister.gov/ER29DE25.021/ER29DE25.021_original_size.png";
const DOL_WAGE_URL = "https://flag.dol.gov/wage-data/wage-search";
const DOL_PERFORMANCE_URL = "https://www.dol.gov/agencies/eta/foreign-labor/performance";

interface ManifestCounts {
  socCount: number;
  countiesPerSoc: number;
  seriesStart: string;
}

function getManifestCounts(): ManifestCounts {
  try {
    const manifestPath = path.join(process.cwd(), "public", "jobs-2026-27", "data-manifest.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
      soc_count?: unknown;
      counties_per_soc?: unknown;
      mapped_rows?: unknown;
    };
    const socCount = typeof manifest.soc_count === "number" ? manifest.soc_count : 848;
    const countiesPerSoc =
      typeof manifest.counties_per_soc === "number"
        ? manifest.counties_per_soc
        : typeof manifest.mapped_rows === "number" && socCount > 0
          ? Math.round(manifest.mapped_rows / socCount)
          : 3145;
    return { socCount, countiesPerSoc, seriesStart: "07/26" };
  } catch {
    return { socCount: 848, countiesPerSoc: 3145, seriesStart: "07/26" };
  }
}

export default function Home() {
  const { socCount, countiesPerSoc } = getManifestCounts();

  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col relative font-sans">
      <Navbar />
      <WageRuleTopBanner />

      <div className="page-container pt-5 pb-8 sm:pt-7 sm:pb-10 flex flex-col gap-4 sm:gap-5 flex-grow">
        {/* Compact, High-Clarity Page Header */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between" aria-labelledby="page-title">
          <div className="space-y-1.5 max-w-2xl">
            <h1 id="page-title" className="type-h1">
              H-1B Wage Levels Map &amp; Checker
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-text-muted">
              Check official Level I–IV prevailing wage thresholds across{" "}
              <span className="tabular-nums font-semibold text-text-primary">
                {countiesPerSoc.toLocaleString()}
              </span>{" "}
              U.S. counties and{" "}
              <span className="tabular-nums font-semibold text-text-primary">
                {socCount.toLocaleString()}
              </span>{" "}
              SOC codes, compare Feb 2027 estimates, and inspect employer LCA filings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:justify-end shrink-0">
            <span className="badge badge-success py-1.5 px-2.5">
              <FileCheck2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              OFLC 07/2026–06/2027
            </span>
            <ShareLinkButton />
          </div>
        </header>

        {/* Interactive Workspace */}
        <WageWorkspace />

        {/* Data Trust & Provenance Strip — Clear distinction between official, historical, and modeled */}
        <section aria-labelledby="data-status-heading" className="grid grid-cols-1 gap-3 md:grid-cols-3 pt-1">
          <h2 id="data-status-heading" className="sr-only">
            Data sources and freshness
          </h2>
          <div className="card-container p-4 flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-success-border bg-success-bg text-success-text">
              <FileCheck2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="type-label">Official DOL Wage Data</h3>
                <span className="badge badge-success">Active</span>
              </div>
              <p className="mt-1 type-caption font-normal text-text-muted leading-relaxed">
                U.S. DOL OFLC series 07/2026–06/2027. Updated annually each July across all counties.
              </p>
            </div>
          </div>

          <div className="card-container p-4 flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-brand-primary-border bg-brand-primary-muted text-brand-primary">
              <Database className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="type-label">Employer LCA Filings</h3>
                <span className="badge badge-primary">Historical</span>
              </div>
              <p className="mt-1 type-caption font-normal text-text-muted leading-relaxed">
                Certified DOL disclosures from FY 2022–2026 Q3 showing actual SOC codes filed.
              </p>
            </div>
          </div>

          <div className="card-container p-4 flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-warning-border bg-warning-bg text-warning-text">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="type-label">Feb 2027 Projections</h3>
                <span className="badge badge-warning">Modeled</span>
              </div>
              <p className="mt-1 type-caption font-normal text-text-muted leading-relaxed">
                Estimated 34th–88th percentile floors (FR Doc. 2026-25225). Not official DOL dollar tables.
              </p>
            </div>
          </div>
        </section>

        {/* Crawlable Level I-IV Summary Table */}
        <section aria-labelledby="levels-overview-heading" className="card-container overflow-hidden">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border bg-bg-subtle px-4 py-3.5 sm:px-5">
            <div>
              <h2 id="levels-overview-heading" className="type-h4">
                H-1B Prevailing Wage Levels (I–IV) at a Glance
              </h2>
              <p className="type-caption font-normal text-text-muted-strong">
                Dollar cutoffs vary by SOC code and county. Percentiles shift under DOL FR Doc. 2026-25225 on Feb 9, 2027.
              </p>
            </div>
            <div className="flex flex-wrap gap-4 type-caption font-semibold whitespace-nowrap">
              <Link href="/wage-levels-explained" prefetch={false} className="text-brand-primary hover:underline">
                Full Level 1–4 guide
              </Link>
              <Link href="/wage-rule-2027" prefetch={false} className="text-text-secondary hover:text-text-primary hover:underline">
                Feb 9, 2027 rule
              </Link>
            </div>
          </div>
          <p className="border-b border-border bg-bg-surface px-4 py-1.5 type-caption sm:hidden">
            Scroll sideways to compare percentiles and lottery weights
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left">
              <thead>
                <tr className="table-header-row">
                  <th className="px-4 py-2.5 sm:px-5">Wage level</th>
                  <th className="px-3 py-2.5">Active 2026–27</th>
                  <th className="px-3 py-2.5">Feb 9, 2027 rule</th>
                  <th className="px-4 py-2.5 text-right sm:px-5">Lottery entries</th>
                </tr>
              </thead>
              <tbody className="bg-bg-surface">
                {([
                  { level: 1 as const, badgeClass: "badge-l1", name: "Level I (Entry)", cur: "17th percentile", next: "34th percentile", weight: "1×", odds: "~15%" },
                  { level: 2 as const, badgeClass: "badge-l2", name: "Level II (Qualified)", cur: "34th percentile", next: "52nd percentile", weight: "2×", odds: "~30%" },
                  { level: 3 as const, badgeClass: "badge-l3", name: "Level III (Experienced)", cur: "50th percentile", next: "70th percentile", weight: "3×", odds: "~46%" },
                  { level: 4 as const, badgeClass: "badge-l4", name: "Level IV (Fully Competent)", cur: "67th percentile", next: "88th percentile", weight: "4×", odds: "~61%" },
                ]).map((row) => {
                  const token = WAGE_LEVEL_TOKENS[row.level];
                  return (
                    <tr key={row.name} className="hover:bg-bg-main transition-colors">
                      <td className="table-cell sm:px-5 font-semibold text-text-primary">
                        <span className={`badge ${row.badgeClass}`}>
                          <span className="h-2 w-2 rounded-xs shrink-0" style={{ backgroundColor: token.graphic }} aria-hidden="true" />
                          {row.name}
                        </span>
                      </td>
                      <td className="table-cell px-3 tabular-nums text-text-secondary">{row.cur}</td>
                      <td className="table-cell px-3 tabular-nums font-semibold text-brand-primary">{row.next}</td>
                      <td className="table-cell sm:px-5 text-right tabular-nums">
                        <span className="font-bold text-text-primary">{row.weight}</span>
                        <span className="ml-1.5 text-text-muted font-normal">({row.odds} est.)</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Browse Directories */}
        <section aria-labelledby="quick-browse-heading" className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <h2 id="quick-browse-heading" className="sr-only">
            Browse Wage Directories
          </h2>
          <div className="card-container p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-bg-subtle text-brand-primary">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="type-h4">Wages by State (50 + D.C.)</h3>
                  <p className="type-caption font-normal text-text-muted">
                    County thresholds and state medians for top sponsored roles.
                  </p>
                </div>
              </div>
              <Link
                href="/states"
                prefetch={false}
                className="inline-flex shrink-0 items-center gap-1 type-caption font-semibold text-brand-primary hover:underline whitespace-nowrap"
              >
                All states
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { code: "CA", name: "California" },
                { code: "TX", name: "Texas" },
                { code: "NY", name: "New York" },
                { code: "WA", name: "Washington" },
                { code: "NJ", name: "New Jersey" },
                { code: "IL", name: "Illinois" },
              ].map((state) => (
                <Link
                  key={state.code}
                  href={`/states/${state.code.toLowerCase()}`}
                  prefetch={false}
                  className="rounded-lg border border-border bg-bg-main px-2.5 py-1 type-caption text-text-primary transition-colors hover:border-brand-primary hover:bg-brand-primary-muted hover:text-brand-primary"
                >
                  {state.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="card-container p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-bg-subtle text-brand-primary">
                  <Briefcase className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="type-h4">Top 50 H-1B SOC Codes</h3>
                  <p className="type-caption font-normal text-text-muted">
                    National and state medians ranked by certified LCA filings.
                  </p>
                </div>
              </div>
              <Link
                href="/soc"
                prefetch={false}
                className="inline-flex shrink-0 items-center gap-1 type-caption font-semibold text-brand-primary hover:underline whitespace-nowrap"
              >
                All 50 SOCs
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { soc: "15-1252", label: "Software Developers" },
                { soc: "15-2051", label: "Data Scientists" },
                { soc: "15-1211", label: "Systems Analysts" },
                { soc: "17-2141", label: "Mechanical Engineers" },
              ].map((role) => (
                <Link
                  key={role.soc}
                  href={`/soc/${role.soc}`}
                  prefetch={false}
                  className="rounded-lg border border-border bg-bg-main px-2.5 py-1 type-caption text-text-primary transition-colors hover:border-brand-primary hover:bg-brand-primary-muted hover:text-brand-primary"
                >
                  {role.label}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Official References & Methodology */}
        <section className="pt-6 border-t border-border" aria-labelledby="sources-heading">
          <h2 id="sources-heading" className="type-h4 mb-4">
            Methodology &amp; Official Data Sources
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-4">
            {[
              {
                href: DOL_WAGE_URL,
                title: "DOL Wage Search (FLAG)",
                desc: "Official prevailing wage levels structured by Standard Occupational Classification (SOC) code and county.",
              },
              {
                href: DOL_PERFORMANCE_URL,
                title: "Foreign Labor Performance Data",
                desc: "Historical certified LCA disclosures (FY 2022–2026 Q3) used for employer-to-SOC title mapping.",
              },
              {
                href: FR_RULE_URL,
                title: "Federal Register H-1B Registration Rule",
                desc: "Final rule establishing the weighted-entry selection model (1×–4×). Estimates do not guarantee selection.",
              },
              {
                href: FR_PROBABILITY_IMAGE_URL,
                title: "DHS Probability Exhibit Model",
                desc: "Published weighted-entry probability table referenced for baseline estimated registration odds (Levels I–IV).",
              },
            ].map((src) => (
              <div key={src.href} className="group">
                <a
                  href={src.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="type-body-sm font-semibold text-text-primary hover:text-brand-primary hover:underline underline-offset-2 transition-colors inline-flex items-center gap-1.5"
                >
                  {src.title}
                  <ExternalLink className="w-3.5 h-3.5 text-text-muted group-hover:text-brand-primary" aria-hidden="true" />
                </a>
                <p className="type-caption font-normal mt-1 leading-relaxed text-text-muted max-w-md">
                  {src.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            buildHomepageSoftwareAppJsonLd(),
            buildDatasetJsonLd({
              name: "DOL OFLC H-1B Prevailing Wage Thresholds (07/2026–06/2027) & Certified LCA Filings",
              description: `County-level H-1B Level I–IV prevailing wage thresholds across ${socCount.toLocaleString()} SOC codes and ${countiesPerSoc.toLocaleString()} U.S. county records, paired with Est. Feb 2027 projections and FY 2022–2026 certified LCA filings.`,
              path: "/",
            }),
          ]),
        }}
      />

      <SiteFooter />
    </main>
  );
}
