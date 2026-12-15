import fs from "fs";
import path from "path";
import { Suspense } from "react";
import { ExternalLink, Map as MapIcon } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import DataNoticeBanner from "@/components/DataNoticeBanner";
import WageRuleTopBanner from "@/components/WageRuleTopBanner";
import ShareLinkButton from "@/components/ShareLinkButton";
import WageWorkspace from "@/components/WageWorkspace";

const FR_RULE_URL =
  "https://www.federalregister.gov/documents/2025/12/29/2025-23853/weighted-selection-process-for-registrants-and-petitioners-seeking-to-file-cap-subject-h-1b";
const FR_PROBABILITY_IMAGE_URL =
  "https://img.federalregister.gov/ER29DE25.021/ER29DE25.021_original_size.png";
const DOL_WAGE_URL = "https://www.flcdatacenter.com/";
const DOL_PERFORMANCE_URL = "https://www.dol.gov/agencies/eta/foreign-labor/performance";

function getManifestSocCount(): number {
  try {
    const manifestPath = path.join(process.cwd(), "public", "jobs-2026-27", "data-manifest.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as { soc_count?: unknown };
    return typeof manifest.soc_count === "number" ? manifest.soc_count : 848;
  } catch {
    return 848;
  }
}

export default function Home() {
  const socCount = getManifestSocCount();

  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col relative font-sans">
      <Navbar />
      <WageRuleTopBanner />
      <DataNoticeBanner dolWageUrl={DOL_WAGE_URL} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 sm:py-8 flex flex-col gap-3.5 sm:gap-5 flex-grow w-full">
        {/* Page Header */}
        <section className="border-b border-[var(--border-subtle)] pb-4 pt-0.5 sm:pb-7 sm:pt-1" aria-labelledby="page-title">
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
                H-1B Wage Map 🇺🇸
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
                  <p className="font-mono text-sm sm:text-lg font-bold tracking-tight text-[var(--foreground)]">3,131</p>
                  <p className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--foreground-muted)]">
                    counties
                  </p>
                </div>
                <div>
                  <p className="font-mono text-sm sm:text-lg font-bold tracking-tight text-[var(--foreground)]">07/26</p>
                  <p className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--foreground-muted)]">
                    series start
                  </p>
                </div>
              </div>
              <ShareLinkButton />
            </div>
          </div>
        </section>

        {/* Interactive Workspace */}
        <Suspense
          fallback={
            <div className="space-y-5" aria-label="Loading interactive workspace">
              <div className="h-52 w-full animate-pulse rounded-[var(--radius-surface)] bg-slate-100" />
              <div className="h-[500px] w-full animate-pulse rounded-2xl bg-slate-100 md:h-[650px]" />
            </div>
          }
        >
          <WageWorkspace />
        </Suspense>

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
                  DOL FLC Data Center <ExternalLink className="w-3 h-3 opacity-50 group-hover:opacity-100" aria-hidden="true" />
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

      <SiteFooter />
    </main>
  );
}
