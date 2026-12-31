import fs from "fs";
import path from "path";
import Link from "next/link";
import { ArrowRight, Briefcase, ExternalLink, Map as MapIcon, MapPin } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import WageRuleTopBanner from "@/components/WageRuleTopBanner";
import ShareLinkButton from "@/components/ShareLinkButton";
import WageWorkspace from "@/components/WageWorkspace";
import { buildDatasetJsonLd, buildHomepageSoftwareAppJsonLd } from "@/lib/seoSchemas";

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
  const { socCount, countiesPerSoc, seriesStart } = getManifestCounts();

  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col relative font-sans">
      <Navbar />
      <WageRuleTopBanner />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 sm:py-8 flex flex-col gap-3 sm:gap-5 flex-grow w-full">
        {/* Page Header */}
        <section className="border-b border-[var(--border-subtle)] pb-3 pt-0.5 sm:pb-7 sm:pt-1" aria-labelledby="page-title">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3 sm:gap-4">
            <div>
              <div className="mb-1.5 sm:mb-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[var(--foreground-muted)]">
                <span className="inline-flex items-center gap-1.5 sm:gap-2 text-[var(--brand-primary)]">
                  <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  Wage intelligence workspace
                </span>
                <span className="h-1 w-1 rounded-full bg-[var(--border-strong)]" aria-hidden="true" />
                <span>Data series 07/2026 - 06/2027</span>
              </div>
              <h1 id="page-title" className="text-2xl font-bold tracking-[-0.02em] text-[var(--foreground)] sm:text-4xl">
                H-1B Wage Levels Map &amp; Checker
              </h1>
              <p className="mt-1 sm:mt-2 max-w-3xl text-sm sm:text-[15px] font-medium leading-snug sm:leading-7 text-[var(--foreground-muted)]">
                Find your SOC code and check prevailing wage levels across U.S. counties to determine your lottery selection odds.
              </p>
            </div>
            <div className="flex flex-row items-center justify-between gap-3 lg:flex-col lg:items-end">
              <div className="grid grid-cols-3 gap-3 sm:gap-4 text-left lg:text-right">
                <div>
                  <p className="font-mono text-sm sm:text-lg font-bold tracking-tight text-[var(--foreground)]">
                    {socCount.toLocaleString()}
                  </p>
                  <p className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--foreground-muted)]">
                    SOC codes
                  </p>
                </div>
                <div>
                  <p className="font-mono text-sm sm:text-lg font-bold tracking-tight text-[var(--foreground)]">
                    {countiesPerSoc.toLocaleString()}
                  </p>
                  <p className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--foreground-muted)]">
                    counties
                  </p>
                </div>
                <div>
                  <p className="font-mono text-sm sm:text-lg font-bold tracking-tight text-[var(--foreground)]">{seriesStart}</p>
                  <p className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--foreground-muted)]">
                    series start
                  </p>
                </div>
              </div>
              <ShareLinkButton />
            </div>
          </div>
        </section>

        {/* Interactive Workspace (statically pre-rendered; URL sync isolated inside child Suspense) */}
        <WageWorkspace />

        {/* Crawlable Level I-IV Summary Table */}
        <section aria-labelledby="levels-overview-heading" className="card-container overflow-hidden mt-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-subtle)] bg-[var(--background-alt)] px-4 py-3 sm:px-5">
            <div>
              <h2 id="levels-overview-heading" className="text-sm font-bold text-[var(--foreground)] sm:text-base">
                H-1B Prevailing Wage Levels (I–IV) at a Glance
              </h2>
              <p className="text-xs font-medium text-[var(--foreground-muted)]">
                Dollar cutoffs vary by SOC code and county. Percentiles shift under DOL FR Doc. 2026-25225 on Feb 9, 2027.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-xs font-bold whitespace-nowrap">
              <Link href="/wage-levels-explained" prefetch={false} className="text-[var(--brand-primary)] hover:underline">
                Full Level 1–4 Guide
              </Link>
              <Link href="/wage-rule-2027" prefetch={false} className="text-[var(--foreground-muted)] hover:text-[var(--foreground)] hover:underline">
                Feb 9, 2027 Rule
              </Link>
            </div>
          </div>
          <p className="border-b border-[var(--border-subtle)] bg-white px-4 py-1.5 text-[10px] font-medium text-[var(--foreground-muted)] sm:hidden">
            Swipe horizontally to view all percentiles &amp; lottery weights &rarr;
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-white text-[10px] font-bold uppercase tracking-wider text-[var(--foreground-muted)]">
                  <th className="px-4 py-2.5 sm:px-5">Wage Level</th>
                  <th className="px-3 py-2.5">Active 2026–27 Percentile</th>
                  <th className="px-3 py-2.5">Feb 9, 2027 Rule Percentile</th>
                  <th className="px-4 py-2.5 text-right sm:px-5">Lottery Entries</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] bg-white">
                <tr>
                  <td className="px-4 py-2.5 sm:px-5 font-bold text-[var(--foreground)]">Level I (Entry)</td>
                  <td className="px-3 py-2.5 font-mono">17th percentile</td>
                  <td className="px-3 py-2.5 font-mono font-semibold text-[var(--brand-primary)]">34th percentile</td>
                  <td className="px-4 py-2.5 sm:px-5 text-right font-mono font-bold">1×</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 sm:px-5 font-bold text-[var(--foreground)]">Level II (Qualified)</td>
                  <td className="px-3 py-2.5 font-mono">34th percentile</td>
                  <td className="px-3 py-2.5 font-mono font-semibold text-[var(--brand-primary)]">52nd percentile</td>
                  <td className="px-4 py-2.5 sm:px-5 text-right font-mono font-bold">2×</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 sm:px-5 font-bold text-[var(--foreground)]">Level III (Experienced)</td>
                  <td className="px-3 py-2.5 font-mono">50th percentile</td>
                  <td className="px-3 py-2.5 font-mono font-semibold text-[var(--brand-primary)]">70th percentile</td>
                  <td className="px-4 py-2.5 sm:px-5 text-right font-mono font-bold">3×</td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 sm:px-5 font-bold text-[var(--foreground)]">Level IV (Fully Competent)</td>
                  <td className="px-3 py-2.5 font-mono">67th percentile</td>
                  <td className="px-3 py-2.5 font-mono font-semibold text-[var(--brand-primary)]">88th percentile</td>
                  <td className="px-4 py-2.5 sm:px-5 text-right font-mono font-bold">4×</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Quick Browse Strip (States + Top 50 SOCs) */}
        <section aria-labelledby="quick-browse-heading" className="mt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="quick-browse-heading"
              className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--foreground-muted)]"
            >
              Browse Wage Directories
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="card-container p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--foreground)]">Wages by State (50 + D.C.)</h3>
                    <p className="text-xs font-medium text-[var(--foreground-muted)]">
                      County thresholds &amp; state medians for top sponsored roles.
                    </p>
                  </div>
                </div>
                <Link
                  href="/states"
                  prefetch={false}
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[var(--brand-primary)] hover:underline whitespace-nowrap"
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
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--background-alt)] px-2.5 py-1 text-xs font-semibold text-[var(--foreground)] transition-colors hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-muted)] hover:text-[var(--brand-primary)]"
                  >
                    {state.name}
                  </Link>
                ))}
              </div>
            </div>

            <div className="card-container p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]">
                    <Briefcase className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--foreground)]">Top 50 H-1B SOC Codes</h3>
                    <p className="text-xs font-medium text-[var(--foreground-muted)]">
                      National &amp; state medians ranked by certified LCA filings.
                    </p>
                  </div>
                </div>
                <Link
                  href="/soc"
                  prefetch={false}
                  className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[var(--brand-primary)] hover:underline whitespace-nowrap"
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
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--background-alt)] px-2.5 py-1 text-xs font-semibold text-[var(--foreground)] transition-colors hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-muted)] hover:text-[var(--brand-primary)]"
                  >
                    {role.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Industry Standard References Section */}
        <section className="mt-8 pt-8 border-t border-[var(--border-subtle)]">
          <h2 className="text-xs font-bold text-[var(--foreground-muted)] uppercase tracking-widest mb-5">
            Methodology &amp; Official Data Sources
          </h2>

          <ol className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-4 text-sm">
            <li className="flex items-start gap-3 text-[var(--foreground-muted)] group">
              <span className="font-mono text-[10px] font-bold bg-[var(--surface-muted)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)] mt-0.5">
                01
              </span>
              <div>
                <a
                  href={DOL_WAGE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[var(--foreground)] hover:text-[var(--brand-primary)] hover:underline underline-offset-2 transition-all inline-flex items-center gap-1"
                >
                  DOL Wage Search (FLAG) <ExternalLink className="w-3 h-3 opacity-50 group-hover:opacity-100" aria-hidden="true" />
                </a>
                <p className="text-xs mt-1 leading-relaxed">
                  Official prevailing wage levels structured by Standard Occupational Classification (SOC) code and localized county data.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3 text-[var(--foreground-muted)] group">
              <span className="font-mono text-[10px] font-bold bg-[var(--surface-muted)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)] mt-0.5">
                02
              </span>
              <div>
                <a
                  href={DOL_PERFORMANCE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[var(--foreground)] hover:text-[var(--brand-primary)] hover:underline underline-offset-2 transition-all inline-flex items-center gap-1"
                >
                  Foreign Labor Performance Data <ExternalLink className="w-3 h-3 opacity-50 group-hover:opacity-100" aria-hidden="true" />
                </a>
                <p className="text-xs mt-1 leading-relaxed">
                  Historical certified LCA filings utilized for accurate employer-to-title probability mapping and analytics.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3 text-[var(--foreground-muted)] group">
              <span className="font-mono text-[10px] font-bold bg-[var(--surface-muted)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)] mt-0.5">
                03
              </span>
              <div>
                <a
                  href={FR_RULE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[var(--foreground)] hover:text-[var(--brand-primary)] hover:underline underline-offset-2 transition-all inline-flex items-center gap-1"
                >
                  Federal Register H-1B Registration Rule <ExternalLink className="w-3 h-3 opacity-50 group-hover:opacity-100" aria-hidden="true" />
                </a>
                <p className="text-xs mt-1 leading-relaxed">
                  The registration rule behind the weighted-entry estimates shown on the map. Estimates are not a guarantee of selection.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3 text-[var(--foreground-muted)] group">
              <span className="font-mono text-[10px] font-bold bg-[var(--surface-muted)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)] mt-0.5">
                04
              </span>
              <div>
                <a
                  href={FR_PROBABILITY_IMAGE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[var(--foreground)] hover:text-[var(--brand-primary)] hover:underline underline-offset-2 transition-all inline-flex items-center gap-1"
                >
                  Probability Exhibit Model <ExternalLink className="w-3 h-3 opacity-50 group-hover:opacity-100" aria-hidden="true" />
                </a>
                <p className="text-xs mt-1 leading-relaxed">
                  Published weighted-entry probability table used to explain the estimated registration odds for Levels I through IV.
                </p>
              </div>
            </li>
          </ol>
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            buildHomepageSoftwareAppJsonLd(),
            buildDatasetJsonLd({
              name: "DOL OFLC H-1B Prevailing Wage Thresholds (07/2026–06/2027) & Certified LCA Filings",
              description:
                "County-level H-1B Level I–IV prevailing wage thresholds across 848 SOC codes and 3,145 U.S. county records, paired with Est. Feb 2027 projections and FY 2022–2026 certified LCA filings.",
              path: "/",
            }),
          ]),
        }}
      />

      <SiteFooter />
    </main>
  );
}
