import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, CheckCircle2, Info, Scale } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import Breadcrumbs from "@/components/Breadcrumbs";
import { readWageDataset } from "@/lib/seoData";
import { buildPageMetadata } from "@/lib/seoMetadata";
import { SITEMAP_LASTMOD } from "@/lib/seoContent";
import { buildBreadcrumbJsonLd, buildTechArticleJsonLd } from "@/lib/seoSchemas";
import { WAGE_LEVEL_TOKENS } from "@/lib/designTokens";

export const metadata: Metadata = buildPageMetadata({
  title: "H-1B Wage Levels 1–4 Salary Ranges",
  description:
    "Understand H-1B Level 1–4 wage ranges, percentiles (17–67 vs. Feb 2027 34–88), Job Zone rules, $60k minimum myths & real 2026–27 county examples.",
  path: "/wage-levels-explained",
  type: "article",
});

const EXAMPLE_ROLES = [
  { soc: "15-1252", label: "Software Developers" },
  { soc: "15-2051", label: "Data Scientists" },
  { soc: "13-1111", label: "Management Analysts" },
] as const;

const EXAMPLE_COUNTIES = [
  { fips: "53033", label: "King County, WA", city: "Seattle", slug: "seattle-wa" },
  { fips: "06085", label: "Santa Clara County, CA", city: "San Jose", slug: "san-jose-santa-clara-ca" },
  { fips: "48453", label: "Travis County, TX", city: "Austin", slug: "austin-tx" },
  { fips: "17031", label: "Cook County, IL", city: "Chicago", slug: "chicago-il" },
] as const;

function getRoleExamples(soc: string) {
  const current = readWageDataset(soc, "current");
  const projected = readWageDataset(soc, "projected");
  return EXAMPLE_COUNTIES.map((county) => ({
    ...county,
    current: current[county.fips] ?? [0, 0, 0, 0],
    projected: projected[county.fips] ?? [0, 0, 0, 0],
  })).filter((row) => row.current[0] > 0);
}

const PERCENTILE_ROWS = [
  {
    levelNum: 1 as const,
    badgeClass: "badge-l1",
    level: "Level I (Entry)",
    currentPct: "17th percentile",
    newPct: "34th percentile",
    entries: "1×",
    experience: "Basic understanding; closely supervised entry-level duties",
  },
  {
    levelNum: 2 as const,
    badgeClass: "badge-l2",
    level: "Level II (Qualified)",
    currentPct: "34th percentile",
    newPct: "52nd percentile",
    entries: "2×",
    experience: "Good understanding; performs moderately complex tasks with limited judgment",
  },
  {
    levelNum: 3 as const,
    badgeClass: "badge-l3",
    level: "Level III (Experienced)",
    currentPct: "50th percentile",
    newPct: "70th percentile",
    entries: "3×",
    experience: "Sound understanding; exercises independent judgment, may supervise staff",
  },
  {
    levelNum: 4 as const,
    badgeClass: "badge-l4",
    level: "Level IV (Fully Competent)",
    currentPct: "67th percentile",
    newPct: "88th percentile",
    entries: "4×",
    experience: "Senior/lead duties; advanced planning, management, or independent execution",
  },
] as const;

export default function WageLevelsExplainedPage() {
  const roleTables = EXAMPLE_ROLES.map((role) => ({
    ...role,
    rows: getRoleExamples(role.soc),
  }));

  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />

      <div className="page-container-narrow py-8 sm:py-10 flex-grow flex flex-col gap-8">
        <header className="border-b border-border pb-6 space-y-4">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "H-1B Wage Levels 1–4 Guide" }]} />
          <div className="flex items-center gap-2 type-caption font-semibold text-brand-primary">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Evergreen guide · OFLC 2026–27 &amp; Feb 9, 2027 rule
          </div>
          <h1 className="type-h1">
            H-1B Wage Levels 1–4 Salary Ranges &amp; How They Work
          </h1>
          <p className="max-w-3xl type-body text-text-muted">
            There is <strong className="text-text-primary">no single nationwide H-1B salary range</strong>. Your required Level I–IV wage cutoff depends on your exact <strong className="text-text-primary">SOC occupation code</strong>, <strong className="text-text-primary">worksite county</strong>, and the active DOL OEWS percentile formula.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link href="/" prefetch={false} className="btn-primary">
              Check Your County &amp; Salary
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/wage-rule-2027" prefetch={false} className="btn-secondary">
              Feb 9, 2027 Rule Guide
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </header>

        {/* Master Percentile Table */}
        <section aria-labelledby="master-table-heading" className="space-y-3">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-brand-primary" aria-hidden="true" />
            <h2 id="master-table-heading" className="type-h2">
              Level I–IV Percentile Shift &amp; Weighted Lottery Entries
            </h2>
          </div>
          <p className="type-caption sm:hidden">
            Scroll sideways to compare percentiles, lottery weights, and duties
          </p>
          <div className="card-container overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] border-collapse text-left">
                <thead>
                  <tr className="table-header-row">
                    <th className="whitespace-nowrap px-4 py-3">Wage level</th>
                    <th className="whitespace-nowrap px-3 py-3">Active 2026–27</th>
                    <th className="whitespace-nowrap px-3 py-3 text-brand-primary">Feb 9, 2027 rule</th>
                    <th className="whitespace-nowrap px-3 py-3 text-center">Lottery weight</th>
                    <th className="min-w-[240px] whitespace-nowrap px-4 py-3">Typical experience / duties</th>
                  </tr>
                </thead>
                <tbody className="bg-bg-surface">
                  {PERCENTILE_ROWS.map((row) => {
                    const token = WAGE_LEVEL_TOKENS[row.levelNum];
                    return (
                      <tr key={row.level} className="hover:bg-bg-main transition-colors">
                        <td className="table-cell whitespace-nowrap">
                          <span className={`badge ${row.badgeClass}`}>
                            <span className="h-2 w-2 rounded-xs shrink-0" style={{ backgroundColor: token.graphic }} aria-hidden="true" />
                            {row.level}
                          </span>
                        </td>
                        <td className="table-cell px-3 tabular-nums whitespace-nowrap text-text-secondary">{row.currentPct}</td>
                        <td className="table-cell px-3 tabular-nums font-semibold text-brand-primary whitespace-nowrap">{row.newPct}</td>
                        <td className="table-cell px-3 text-center tabular-nums font-bold text-text-primary">{row.entries}</td>
                        <td className="table-cell text-text-muted">{row.experience}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <p className="type-caption font-normal text-text-muted">
            Weighted lottery entries reflect the DHS rule effective Feb 27, 2026 (FY 2027 cap). New percentiles reflect DOL FR Doc. 2026-25225 effective Feb 9, 2027 (FY 2028 cap).{" "}
            <Link href="/faq" prefetch={false} className="font-semibold text-brand-primary hover:underline">
              Compare both rules on the FAQ page
            </Link>
            .
          </p>
        </section>

        {/* Real Build-Time Dollar Examples */}
        <section aria-labelledby="dollar-examples-heading" className="space-y-5">
          <div>
            <h2 id="dollar-examples-heading" className="type-h2">
              Real 2026–27 County Dollar Ranges (vs. Est. Feb 2027)
            </h2>
            <p className="mt-1 type-body-sm text-text-muted">
              Build-time figures read directly from DOL OFLC 07/2026–06/2027 tables and modeled Est. Feb 2027 projections.
            </p>
          </div>

          {roleTables.map((role) => (
            <div key={role.soc} className="card-container overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-bg-subtle px-4 py-2.5">
                <h3 className="type-h4">
                  {role.label}{" "}
                  <span className="ml-1 tabular-nums type-caption font-semibold text-text-muted-strong">SOC {role.soc}.00</span>
                </h3>
                <Link href={`/soc/${role.soc}`} prefetch={false} className="type-caption font-semibold text-brand-primary hover:underline">
                  All 50 states →
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] border-collapse text-left">
                  <thead>
                    <tr className="table-header-row">
                      <th className="px-4 py-2.5">County / Metro</th>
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
                    {role.rows.map((row) => (
                      <tr key={`${role.soc}-${row.fips}`} className="hover:bg-bg-main transition-colors">
                        <td className="table-cell">
                          <Link href={`/cities/${row.slug}`} prefetch={false} className="font-semibold text-text-primary hover:text-brand-primary hover:underline">
                            {row.city}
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
          ))}
        </section>

        {/* How DOL Determines Wage Level */}
        <section aria-labelledby="how-determined-heading" className="card-container p-5 sm:p-7 space-y-4">
          <h2 id="how-determined-heading" className="type-h2">
            How DOL Determines Your H-1B Wage Level
          </h2>
          <p className="type-body-sm text-text-muted leading-relaxed">
            Wage levels are <strong className="text-text-primary">not</strong> chosen arbitrarily from your salary alone. Employers use the Department of Labor&apos;s step-by-step Prevailing Wage Determination worksheet comparing the job&apos;s requirements against the occupation&apos;s O*NET <strong className="text-text-primary">Job Zone</strong> baseline:
          </p>
          <ul className="space-y-2 type-body-sm text-text-secondary">
            {[
              "Education: Requirements exceeding the O*NET typical degree level add +1 (or more) wage levels.",
              "Experience: Required years above the Job Zone SVP range step the role up from Level I toward Level II–IV.",
              "Special skills, licensure & travel: Specialized requirements not normally expected for entry-level workers can add +1 level.",
              "Supervisory duties: Managing or directing other employees typically pushes the classification upward.",
              "ACWIA institutions: Universities, affiliated nonprofits, and nonprofit/government research organizations use separate ACWIA wage tables (not covered in standard All Industries thresholds on this site).",
            ].map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* $60,000 Myth Buster */}
        <section aria-labelledby="minimum-salary-heading" className="card-info p-5 sm:p-6 space-y-2.5">
          <div className="flex items-center gap-2 type-h4">
            <Info className="h-4 w-4 text-brand-primary" aria-hidden="true" />
            <h2 id="minimum-salary-heading">Is There a Flat $60,000 H-1B Minimum Salary?</h2>
          </div>
          <p className="type-body-sm text-text-secondary leading-relaxed">
            <strong className="text-text-primary">No.</strong> The $60,000 figure is a statutory <em>exemption threshold</em> for H-1B-dependent employers (allowing exemption from certain recruitment/displacement attestations when a worker earns at least $60,000/yr or holds a U.S. master&apos;s degree in a related field). For every H-1B petition, the employer must pay the <strong className="text-text-primary">higher of</strong> the company&apos;s <em>actual wage</em> for similarly employed workers or the <em>OFLC prevailing wage</em> for that SOC code, wage level, and worksite county.
          </p>
        </section>

        {/* Plain-English Glossary for First-Time Visitors */}
        <section aria-labelledby="glossary-heading" className="card-container p-5 sm:p-7 space-y-4">
          <div>
            <h2 id="glossary-heading" className="type-h2">
              Key H-1B wage terms in plain English
            </h2>
            <p className="mt-1 type-body-sm text-text-muted">
              Quick definitions for the acronyms and legal terms used across DOL wage tables and this site.
            </p>
          </div>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              {
                term: "SOC code (Standard Occupational Classification)",
                def: "A 6-digit federal job category (such as 15-1252 for Software Developers) used to pick the right wage table based on actual job duties rather than an internal company title.",
              },
              {
                term: "OFLC & FLAG",
                def: "The Office of Foreign Labor Certification (part of the U.S. Department of Labor) publishes official prevailing wage tables each July inside its FLAG Wage Search portal.",
              },
              {
                term: "OEWS survey",
                def: "The Occupational Employment and Wage Statistics dataset collected by the Bureau of Labor Statistics (BLS) that measures local pay distributions by occupation and county.",
              },
              {
                term: "LCA (Form ETA-9035)",
                def: "The Labor Condition Application your employer submits to DOL promising to pay at least the higher of the prevailing wage or its own actual wage for similar workers.",
              },
              {
                term: "Prevailing wage vs. actual wage",
                def: "Prevailing wage is the government minimum for your SOC code, wage level, and county. Actual wage is what your employer pays comparable coworkers. You must be paid whichever is higher.",
              },
              {
                term: "Job Zone & ACWIA tables",
                def: "Job Zone measures typical education/training for a role on O*NET. Universities and qualifying nonprofit/government research institutions use separate ACWIA wage tables rather than All Industries.",
              },
            ].map((item) => (
              <div key={item.term} className="rounded-xl border border-border bg-bg-main p-3.5">
                <dt className="type-label">{item.term}</dt>
                <dd className="mt-1 type-body-sm text-text-muted leading-relaxed">{item.def}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Next Steps CTA */}
        <section aria-label="Next steps" className="card-container p-5 sm:p-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="type-h4">Ready to check your exact offer?</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 type-caption font-semibold text-brand-primary">
              <Link href="/employers" prefetch={false} className="hover:underline">Find SOC by Employer</Link>
              <Link href="/states" prefetch={false} className="hover:underline">Browse by State</Link>
              <Link href="/soc" prefetch={false} className="hover:underline">Top 50 SOC Codes</Link>
              <Link href="/cities/seattle-wa" prefetch={false} className="hover:underline">Seattle</Link>
              <Link href="/cities/san-jose-santa-clara-ca" prefetch={false} className="hover:underline">San Jose</Link>
            </div>
          </div>
          <Link href="/" prefetch={false} className="btn-primary whitespace-nowrap self-start sm:self-auto">
            Open Interactive Map
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            buildBreadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "H-1B Wage Levels 1–4 Guide", path: "/wage-levels-explained" },
            ]),
            buildTechArticleJsonLd({
              headline: "H-1B Wage Levels 1–4 Salary Ranges & How They Work",
              description:
                "Complete guide to H-1B Level I–IV prevailing wage ranges, percentiles (17–67 vs. Feb 2027 34–88), Job Zone rules, $60k minimum myths, and real 2026–27 county examples.",
              path: "/wage-levels-explained",
              datePublished: "2026-12-28",
              dateModified: SITEMAP_LASTMOD.wageLevelsExplained,
            }),
          ]),
        }}
      />

      <SiteFooter />
    </main>
  );
}
