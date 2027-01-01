import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Briefcase,
  Building2,
  ExternalLink,
  Info,
  MapPin,
  Scale,
  ShieldCheck,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import Breadcrumbs from "@/components/Breadcrumbs";
import ShareLinkButton from "@/components/ShareLinkButton";
import FaqAccordion from "@/components/FaqAccordion";
import {
  ExposureTierImpactBar,
  FilingIntentChart,
  SalaryRangeBar,
  WageLevelMixChart,
  YearlyVolumeChart,
} from "@/components/employers/EmployerCharts";
import {
  buildEmployerFaqItems,
  buildEmployerMeta,
  buildEmployerNarrative,
  formatUsd,
  getAllEmployerSlugs,
  getDominantWageLevel,
  getEmployerIndex,
  getEmployerProfile,
  sharePct,
} from "@/lib/employers";
import { US_STATE_NAMES } from "@/lib/seoData";
import { buildPageMetadata, SITE_URL } from "@/lib/seoMetadata";
import { buildBreadcrumbJsonLd, buildDatasetJsonLd } from "@/lib/seoSchemas";
import {
  WAGE_RULE_2027_FEDERAL_REGISTER_URL,
  WAGE_RULE_2027_PAGE_PATH,
} from "@/lib/wageRule2027";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllEmployerSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const profile = getEmployerProfile(slug);
  if (!profile) return {};
  const { title, description } = buildEmployerMeta(profile);
  return buildPageMetadata({
    title,
    description,
    path: `/employers/${profile.slug}`,
  });
}

export default async function EmployerProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const profile = getEmployerProfile(slug);
  if (!profile) notFound();

  const domLevel = getDominantWageLevel(profile.wageLevels);
  const narrative = buildEmployerNarrative(profile);
  const faqs = buildEmployerFaqItems(profile);
  const topRole = profile.topRoles[0];
  const topLoc = profile.topLocations[0];
  const exp = profile.exposure2027;
  const excl = exp.excludedReasons;
  const totalExcluded =
    excl.partTime +
    excl.missingOrInvalidWage +
    excl.unmatchedCounty +
    excl.unmatchedSoc +
    excl.missingCurrentOflc;

  // Compute deterministic neighbor employers by filing volume rank for crawlable internal linking
  const allIndex = getEmployerIndex();
  const pos = allIndex.findIndex((e) => e.slug === profile.slug);
  const peerLinks = allIndex
    .filter(
      (e, idx) =>
        e.slug !== profile.slug &&
        pos >= 0 &&
        idx >= Math.max(0, pos - 3) &&
        idx <= Math.min(allIndex.length - 1, pos + 3)
    )
    .slice(0, 6);

  const lcaSearchHref = `/employers?company=${encodeURIComponent(profile.primaryLookupName)}`;
  const mapHref = topRole
    ? `/?soc=${topRole.mapSoc}.00${topLoc ? `&state=${topLoc.state}&fips=${topLoc.fips}` : ""}#wage-map-section`
    : "/";

  const statusTotal = Math.max(1, profile.coverage.totalRows);
  const statusRows = [
    { label: "Certified", count: profile.statusBreakdown.certified, badgeClass: "badge-success" },
    { label: "Certified – Withdrawn", count: profile.statusBreakdown.certifiedWithdrawn, badgeClass: "badge-neutral" },
    { label: "Withdrawn", count: profile.statusBreakdown.withdrawn, badgeClass: "badge-neutral" },
    { label: "Denied", count: profile.statusBreakdown.denied, badgeClass: "badge-error" },
  ];

  const domBadgeClass =
    domLevel.level === 1
      ? "badge-l1"
      : domLevel.level === 2
        ? "badge-l2"
        : domLevel.level === 3
          ? "badge-l3"
          : domLevel.level === 4
            ? "badge-l4"
            : "badge-neutral";

  const depBadgeClass =
    profile.compliance.h1bDependent.statusLabel === "H-1B Dependent"
      ? "badge-warning"
      : profile.compliance.h1bDependent.statusLabel === "Not H-1B Dependent"
        ? "badge-success"
        : "badge-neutral";

  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />

      <div className="page-container-narrow py-8 sm:py-10 flex-grow flex flex-col gap-7">
        {/* Header & Hero Summary */}
        <header className="border-b border-border pb-6 space-y-4">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Employers", href: "/employers" },
              { label: "Rankings", href: "/employers/directory" },
              { label: profile.name },
            ]}
          />

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 type-caption font-semibold text-brand-primary tabular-nums">
                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Rank #{profile.rank.toLocaleString("en-US")} H-1B Sponsor · {profile.coverage.periodLabel}
                </span>
                {profile.hqCity && profile.hqState && (
                  <span className="badge badge-neutral">
                    HQ: {profile.hqCity}, {profile.hqState}
                  </span>
                )}
                {profile.compliance.h1bDependent.statusLabel !== "Not Reported" && (
                  <span className={`badge ${depBadgeClass}`}>
                    {profile.compliance.h1bDependent.statusLabel}
                  </span>
                )}
              </div>
              <h1 className="type-h1 break-words">
                {profile.name} H-1B Wage Profile
              </h1>
              <p className="mt-2 max-w-3xl type-body-sm text-text-secondary leading-relaxed">
                {narrative}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
              <Link href={lcaSearchHref} prefetch={false} className="btn-secondary btn-sm whitespace-nowrap">
                Search Job Titles
              </Link>
              <Link href={mapHref} prefetch={false} className="btn-primary btn-sm whitespace-nowrap">
                Open on Wage Map
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <ShareLinkButton />
            </div>
          </div>

          {/* Primary KPI Strip */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 pt-1">
            <div className="card-metric">
              <p className="type-eyebrow text-text-muted">Certified H-1B LCAs</p>
              <p className="mt-1.5 type-stat text-text-primary">
                {profile.coverage.certifiedCount.toLocaleString("en-US")}
              </p>
              <p className="mt-0.5 type-caption type-numeric text-text-muted">
                {profile.coverage.workerPositionsCertified.toLocaleString("en-US")} worker positions
              </p>
            </div>

            <div className="card-metric">
              <p className="type-eyebrow text-text-muted">Median Base Pay</p>
              <p className="mt-1.5 type-stat text-text-primary">
                {formatUsd(profile.salary.median)}
              </p>
              <p className="mt-0.5 type-caption type-numeric text-text-muted">
                IQR {formatUsd(profile.salary.p25)}–{formatUsd(profile.salary.p75)}
              </p>
            </div>

            <div className="card-metric">
              <div className="flex items-center justify-between gap-2">
                <p className="type-eyebrow text-text-muted">Top Wage Tier</p>
                <span className={`badge ${domBadgeClass}`}>{domLevel.shortLabel}</span>
              </div>
              <p className="mt-1.5 type-stat text-text-primary">
                {domLevel.level > 0 ? `${domLevel.sharePct}%` : `${profile.wageSource.surveyPct}%`}
              </p>
              <p className="mt-0.5 type-caption text-text-muted">
                {domLevel.level > 0
                  ? `${domLevel.label} of OEWS filings`
                  : "Private survey share"}
              </p>
            </div>

            <div className="card-metric">
              <p className="type-eyebrow text-text-muted">Est. 2027 &lt; L1</p>
              <p className="mt-1.5 type-stat text-text-primary">
                {exp.modeledCount > 0 ? `${exp.belowEst2027L1Pct}%` : "—"}
              </p>
              <p className="mt-0.5 type-caption type-numeric text-text-muted">
                {exp.modeledCount > 0
                  ? `${exp.belowEst2027L1Count.toLocaleString("en-US")} of ${exp.modeledCount.toLocaleString("en-US")} modeled`
                  : "Insufficient match"}
              </p>
            </div>
          </div>

          {/* Entity Consolidation Transparency */}
          {profile.entityConsolidation.variantCount > 1 && (
            <div className="alert alert-info">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-info-text" aria-hidden="true" />
              <p className="text-xs leading-relaxed">
                <strong>Entity consolidation:</strong> Merged{" "}
                {profile.entityConsolidation.variantCount} legal name variants sharing the same{" "}
                {profile.entityConsolidation.method === "fein"
                  ? "DOL Employer FEIN"
                  : "normalized legal name (FEIN absent)"}
                :{" "}
                {profile.entityConsolidation.variants
                  .slice(0, 5)
                  .map((v) => `${v.name} (${v.count.toLocaleString("en-US")})`)
                  .join(", ")}
                {profile.entityConsolidation.variantCount > 5
                  ? `, and ${(profile.entityConsolidation.variantCount - 5).toLocaleString("en-US")} more`
                  : ""}
                . Distinct subsidiaries with separate FEINs are never auto-merged.
              </p>
            </div>
          )}

          {/* Missing Quarter Data Notice */}
          {profile.coverage.quartersMissing.length > 0 && (
            <p className="type-caption font-normal text-text-muted">
              <strong className="text-text-primary">Dataset scope:</strong> Covers{" "}
              {profile.coverage.quartersIncluded.join(", ")} (H-1B visa class only). Missing source files not included in this build:{" "}
              {profile.coverage.quartersMissing.join(", ")}.
            </p>
          )}
        </header>

        {/* Section 1: Wage Level I–IV Distribution */}
        <section aria-labelledby="wage-levels-heading" className="card-container p-5 sm:p-6 space-y-4">
          <div className="section-header mb-0">
            <p className="type-eyebrow">DOL Form ETA-9035 · Certified H-1B LCAs</p>
            <h2 id="wage-levels-heading" className="type-h2">
              Historical Wage Level I–IV Mix
            </h2>
            <p className="type-body-sm text-text-secondary">
              Share of {profile.name}&rsquo;s OEWS-classified certified filings across prevailing wage tiers (PW_WAGE_LEVEL). Under weighted lottery rules, Levels I–IV correspond to 1×–4× cap entries.
            </p>
          </div>
          <WageLevelMixChart wageLevels={profile.wageLevels} />
        </section>

        {/* Section 2: Offered Base Salary Range & Benchmark Comparison */}
        <section aria-labelledby="salary-range-heading" className="card-container p-5 sm:p-6 space-y-4">
          <div className="section-header mb-0">
            <p className="type-eyebrow">Full-Time Annualized Base Pay (WAGE_RATE_OF_PAY_FROM)</p>
            <h2 id="salary-range-heading" className="type-h2">
              Offered Base Salary Range vs. Prevailing Floor
            </h2>
            <p className="type-body-sm text-text-secondary">
              Computed across{" "}
              <strong className="text-text-primary tabular-nums">
                {profile.salary.count.toLocaleString("en-US")}
              </strong>{" "}
              full-time certified H-1B filings (hourly wages converted at 2,080 hrs/yr; part-time filings excluded from annual equivalents). Base pay only—excludes bonuses, equity, and RSUs.
            </p>
          </div>

          <SalaryRangeBar salary={profile.salary} />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1">
            <div className="rounded-[var(--radius-md)] border border-border bg-bg-main p-3.5">
              <p className="type-caption font-medium text-text-secondary">Median vs. Filed Prevailing Wage</p>
              <p className="mt-1 text-lg font-bold text-text-primary type-numeric">
                {profile.salary.medianSpreadVsFiledPwPct >= 0 ? "+" : ""}
                {profile.salary.medianSpreadVsFiledPwPct}%
              </p>
              <p className="mt-0.5 type-caption type-numeric text-text-muted">
                {profile.salary.aboveFiledPwPct}% offered above filed PW floor
              </p>
            </div>

            <div className="rounded-[var(--radius-md)] border border-border bg-bg-main p-3.5">
              <p className="type-caption font-medium text-text-secondary">vs. Active 2026–27 OFLC Floor</p>
              <p className="mt-1 text-lg font-bold text-text-primary type-numeric">
                {profile.salary.medianSpreadVs2026OflcPct >= 0 ? "+" : ""}
                {profile.salary.medianSpreadVs2026OflcPct}%
              </p>
              <p className="mt-0.5 type-caption type-numeric text-text-muted">
                {profile.salary.atOrBelow2026OflcPct}% at or below 2026–27 county tier
              </p>
            </div>

            <div className="rounded-[var(--radius-md)] border border-border bg-bg-main p-3.5">
              <p className="type-caption font-medium text-text-secondary">Salary Range Filings</p>
              <p className="mt-1 text-lg font-bold text-text-primary type-numeric">
                {profile.salary.rangeOfferPct}%
              </p>
              <p className="mt-0.5 type-caption type-numeric text-text-muted">
                {profile.salary.medianUpperRange > 0
                  ? `Median upper bound: ${formatUsd(profile.salary.medianUpperRange)}`
                  : "Mostly single-point base offers"}
              </p>
            </div>
          </div>

          <p className="type-caption font-normal text-text-muted">
            Note: Historical FY 2024–2026 Q3 LCAs were legally certified against the OFLC wage schedule active on their filing date (not the current 2026–27 schedule).
          </p>
        </section>

        {/* Section 3: Modeled Feb 9, 2027 Wage Rule Exposure (Sensitive Analytical Component) */}
        <section
          aria-labelledby="feb-2027-exposure-heading"
          className="card-highlighted p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge badge-warning">
                  <Scale className="h-3 w-3" aria-hidden="true" />
                  Modeled Sensitivity Estimate
                </span>
                <span className="badge badge-neutral">
                  Not Official DOL Tables
                </span>
              </div>
              <h2 id="feb-2027-exposure-heading" className="type-h2 pt-1">
                Estimated Feb 9, 2027 Wage Rule Exposure
              </h2>
              <p className="type-body-sm text-text-secondary max-w-3xl">
                Compares {profile.name}&rsquo;s historical full-time certified base-pay offers (FY 2024–2026 Q3, unadjusted for wage growth) against our modeled{" "}
                <strong className="text-text-primary">Est. Feb 2027</strong> county prevailing wage thresholds (FR Doc. 2026-25225, 91 FR 82032, effective February 9, 2027).
              </p>
            </div>
            <Link
              href={WAGE_RULE_2027_PAGE_PATH}
              prefetch={false}
              className="btn-secondary btn-sm whitespace-nowrap shrink-0 self-start"
            >
              2027 Rule Guide
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="alert alert-warning" role="note">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-text" aria-hidden="true" />
            <div className="space-y-1 text-xs leading-relaxed">
              <p>
                <strong>Important disclaimer:</strong> This is an analytical stress test of <em>historical</em> base wages—not a legal compliance finding or prediction of future denials. The final rule takes effect prospectively on <strong>February 9, 2027</strong> (applies only to new LCAs filed on or after that date), DOL has not yet published official county-level 2027 dollar tables, and employers may adjust offered pay or use valid independent wage surveys.
              </p>
              <p>
                Official reference:{" "}
                <a
                  href={WAGE_RULE_2027_FEDERAL_REGISTER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-brand-primary underline underline-offset-2"
                >
                  91 FR 82032 (Dec 11, 2026)
                </a>
                .
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-[var(--radius-md)] border border-border bg-bg-surface p-3.5">
              <p className="type-caption font-medium text-text-secondary">Below Est. Feb 2027 Level I</p>
              <p className="mt-1 text-2xl font-bold text-text-primary type-numeric">
                {exp.modeledCount > 0 ? `${exp.belowEst2027L1Pct}%` : "—"}
              </p>
              <p className="mt-0.5 type-caption type-numeric text-text-muted">
                vs. {exp.belowCurrent2026L1Pct}% below active 2026–27 L1
              </p>
            </div>

            <div className="rounded-[var(--radius-md)] border border-border bg-bg-surface p-3.5">
              <p className="type-caption font-medium text-text-secondary">More Recent Subset (FY25–26 Q3)</p>
              <p className="mt-1 text-2xl font-bold text-text-primary type-numeric">
                {exp.recentSubset.modeledCount > 0 ? `${exp.recentSubset.belowEst2027L1Pct}%` : "—"}
              </p>
              <p className="mt-0.5 type-caption type-numeric text-text-muted">
                {exp.recentSubset.modeledCount.toLocaleString("en-US")} LCAs · median {formatUsd(exp.recentSubset.medianSalary)}
              </p>
            </div>

            <div className="rounded-[var(--radius-md)] border border-border bg-bg-surface p-3.5">
              <p className="type-caption font-medium text-text-secondary">Modeling Coverage</p>
              <p className="mt-1 text-2xl font-bold text-text-primary type-numeric">
                {exp.coveragePctOfCertified}%
              </p>
              <p className="mt-0.5 type-caption type-numeric text-text-muted">
                {exp.modeledCount.toLocaleString("en-US")} modeled · {totalExcluded.toLocaleString("en-US")} excluded
              </p>
            </div>
          </div>

          <ExposureTierImpactBar exposure={exp} />

          {/* Exposure by Filed OEWS Level */}
          {exp.byFiledLevel.some((r) => r.modeledCount > 0) && (
            <div className="space-y-2.5">
              <h3 className="type-h4">Sensitivity by Originally Filed Wage Level</h3>
              <div className="overflow-x-auto rounded-[var(--radius-md)] border border-border">
                <table className="w-full min-w-[600px] border-collapse text-left bg-bg-surface">
                  <thead>
                    <tr className="table-header-row">
                      <th className="px-4 py-2.5">Filed Tier</th>
                      <th className="px-3 py-2.5 text-right">Modeled LCAs</th>
                      <th className="px-3 py-2.5 text-right">Meets Est. 2027 Same Tier</th>
                      <th className="px-3 py-2.5 text-right">Drops Lower Tier</th>
                      <th className="px-3 py-2.5 text-right">Below Est. 2027 L1</th>
                      <th className="px-4 py-2.5 text-right">Median Gap to Keep Tier</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exp.byFiledLevel.map((row) => {
                      if (row.modeledCount <= 0) return null;
                      const badgeCls =
                        row.filedLevel === "I"
                          ? "badge-l1"
                          : row.filedLevel === "II"
                            ? "badge-l2"
                            : row.filedLevel === "III"
                              ? "badge-l3"
                              : "badge-l4";
                      return (
                        <tr key={row.filedLevel} className="hover:bg-bg-main transition-colors">
                          <td className="table-cell">
                            <span className={`badge ${badgeCls}`}>Level {row.filedLevel}</span>
                          </td>
                          <td className="table-cell px-3 text-right type-numeric">
                            {row.modeledCount.toLocaleString("en-US")}
                          </td>
                          <td className="table-cell px-3 text-right type-numeric font-semibold text-wage-l4-text">
                            {row.meetsEstSameTierPct}%
                          </td>
                          <td className="table-cell px-3 text-right type-numeric text-text-secondary">
                            {row.dropsToLowerTierPct}%
                          </td>
                          <td className="table-cell px-3 text-right type-numeric font-semibold text-wage-l1-text">
                            {row.belowEstL1Pct}%
                          </td>
                          <td className="table-cell text-right type-numeric text-text-primary">
                            {row.medianGapToKeepTier > 0 ? formatUsd(row.medianGapToKeepTier) : "$0"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Methodology & Exclusions */}
          <div className="rounded-[var(--radius-md)] border border-border bg-bg-subtle p-4 space-y-2 text-xs text-text-secondary leading-relaxed">
            <p className="font-semibold text-text-primary">
              Methodology &amp; Uncertainty Notes
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Projection model:</strong> Truncated Log-Normal inversion of active DOL OFLC 2026–27 county wage tables using 34th / ~52nd / ~70th / 88th percentile anchors (equal-thirds interpolation per INA § 212(p)(4)).
              </li>
              <li>
                <strong>Conservative wage floor:</strong> Uses <code className="type-numeric">WAGE_RATE_OF_PAY_FROM</code> (bottom of range when a range is listed) to align with DHS weighted-selection guidance.
              </li>
              <li>
                <strong>Worksite caveat:</strong> {exp.singleWorksiteModeled.toLocaleString("en-US")} single-worksite and {exp.multiWorksiteModeled.toLocaleString("en-US")} multi-worksite filings are matched using the primary county row only; secondary worksites on multi-location LCAs may carry different county thresholds.
              </li>
              <li>
                <strong>Excluded filings ({totalExcluded.toLocaleString("en-US")}):</strong>{" "}
                {excl.partTime.toLocaleString("en-US")} part-time,{" "}
                {excl.missingOrInvalidWage.toLocaleString("en-US")} missing/outlier wage,{" "}
                {excl.unmatchedCounty.toLocaleString("en-US")} unmatched county,{" "}
                {excl.unmatchedSoc.toLocaleString("en-US")} unmatched SOC,{" "}
                {excl.missingCurrentOflc.toLocaleString("en-US")} missing OFLC tuple.
              </li>
            </ul>
          </div>
        </section>

        {/* Section 4: Filing Intent & Placement / Compliance */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section aria-labelledby="filing-intent-heading" className="card-container p-5 sm:p-6 space-y-4">
            <div className="section-header mb-0">
              <p className="type-eyebrow">Certified H-1B Petition Types</p>
              <h2 id="filing-intent-heading" className="type-h3">
                Filing Intent Breakdown
              </h2>
            </div>
            <FilingIntentChart intent={profile.filingIntent} />
          </section>

          <section aria-labelledby="placement-survey-heading" className="card-container p-5 sm:p-6 space-y-5">
            <div className="space-y-3">
              <div className="section-header mb-0">
                <p className="type-eyebrow">Worksite &amp; Regulatory Indicators</p>
                <h2 id="placement-survey-heading" className="type-h3">
                  Third-Party Placement &amp; Dependency
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-[var(--radius-md)] border border-border bg-bg-main p-3">
                  <p className="type-caption font-medium text-text-secondary">Secondary Entity (3rd-Party)</p>
                  <p className="mt-1 text-xl font-bold text-text-primary type-numeric">
                    {profile.compliance.secondaryEntity.yesPct}%
                  </p>
                  <p className="type-caption type-numeric text-text-muted">
                    {profile.compliance.secondaryEntity.yes.toLocaleString("en-US")} yes /{" "}
                    {profile.compliance.secondaryEntity.no.toLocaleString("en-US")} no
                  </p>
                </div>

                <div className="rounded-[var(--radius-md)] border border-border bg-bg-main p-3">
                  <p className="type-caption font-medium text-text-secondary">Private Wage Survey</p>
                  <p className="mt-1 text-xl font-bold text-text-primary type-numeric">
                    {profile.wageSource.surveyPct}%
                  </p>
                  <p className="type-caption type-numeric text-text-muted">
                    {profile.wageSource.survey.toLocaleString("en-US")} of{" "}
                    {profile.coverage.certifiedCount.toLocaleString("en-US")} LCAs
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <span className={`badge ${depBadgeClass}`}>
                  H-1B Dependency: {profile.compliance.h1bDependent.statusLabel}
                </span>
                {profile.compliance.willfulViolator.yes > 0 ? (
                  <span className="badge badge-error">
                    Willful Violator Flagged ({profile.compliance.willfulViolator.yes})
                  </span>
                ) : (
                  <span className="badge badge-neutral">
                    Willful Violator: No
                  </span>
                )}
              </div>
            </div>

            {/* Top Private Wage Surveys */}
            {profile.wageSource.topSurveys.length > 0 && (
              <div className="border-t border-border pt-4 space-y-2">
                <p className="type-label">Independent Surveys Cited</p>
                <ul className="space-y-1.5 text-xs">
                  {profile.wageSource.topSurveys.map((s) => (
                    <li key={s.name} className="flex items-center justify-between gap-2">
                      <span className="truncate text-text-secondary">{s.name}</span>
                      <span className="shrink-0 font-semibold text-text-primary type-numeric">
                        {s.count.toLocaleString("en-US")}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Top Secondary Entity End Clients */}
            {profile.compliance.secondaryEntity.topClients.length > 0 && (
              <div className="border-t border-border pt-4 space-y-2">
                <p className="type-label">Top Disclosed End-Client Sites</p>
                <ul className="space-y-1.5 text-xs">
                  {profile.compliance.secondaryEntity.topClients.map((c) => (
                    <li key={c.name} className="flex items-center justify-between gap-2">
                      <span className="truncate text-text-secondary">{c.name}</span>
                      <span className="shrink-0 font-semibold text-text-primary type-numeric">
                        {c.count.toLocaleString("en-US")}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>

        {/* Section 5: Yearly Volume & Filing Status Separation */}
        <section aria-labelledby="yearly-status-heading" className="card-container p-5 sm:p-6 space-y-5">
          <div className="section-header mb-0">
            <p className="type-eyebrow">Status Integrity &amp; Historical Trend</p>
            <h2 id="yearly-status-heading" className="type-h2">
              Filing Outcomes &amp; Yearly Volume
            </h2>
            <p className="type-body-sm text-text-secondary">
              Wage, tier, intent, and exposure analytics on this page use <strong className="text-text-primary">Certified</strong> H-1B LCAs exclusively. Non-certified outcomes are separated below for transparency.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {statusRows.map((row) => (
              <div key={row.label} className="rounded-[var(--radius-md)] border border-border bg-bg-main p-3 space-y-1">
                <span className={`badge ${row.badgeClass}`}>{row.label}</span>
                <p className="text-lg font-bold text-text-primary type-numeric pt-0.5">
                  {row.count.toLocaleString("en-US")}
                </p>
                <p className="type-caption type-numeric text-text-muted">
                  {sharePct(row.count, statusTotal)}% of total rows
                </p>
              </div>
            ))}
          </div>

          <YearlyVolumeChart yearlyTrend={profile.yearlyTrend} />
        </section>

        {/* Section 6: Top Roles (SOC Codes) */}
        {profile.topRoles.length > 0 && (
          <section aria-labelledby="top-roles-heading" className="space-y-3">
            <div>
              <h2 id="top-roles-heading" className="type-h2 flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-brand-primary" aria-hidden="true" />
                Top Sponsored H-1B Occupations (SOC Codes)
              </h2>
              <p className="type-caption font-normal text-text-muted">
                Ranked by certified H-1B LCAs in FY 2024–2026 Q3. Click any SOC code to view national county benchmarks.
              </p>
            </div>
            <div className="card-container overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] border-collapse text-left">
                  <thead>
                    <tr className="table-header-row">
                      <th className="px-4 py-2.5">Occupation &amp; SOC</th>
                      <th className="px-3 py-2.5 text-right">Certified</th>
                      <th className="px-3 py-2.5 text-right">Share</th>
                      <th className="px-3 py-2.5 text-right">Median Base</th>
                      <th className="px-3 py-2.5 text-right">Est. 27 &lt; L1</th>
                      <th className="px-4 py-2.5 text-right">Map</th>
                    </tr>
                  </thead>
                  <tbody className="bg-bg-surface">
                    {profile.topRoles.map((role) => (
                      <tr key={role.soc} className="hover:bg-bg-main transition-colors">
                        <td className="table-cell">
                          <Link
                            href={`/soc/${role.mapSoc}`}
                            prefetch={false}
                            className="font-semibold text-text-primary hover:text-brand-primary hover:underline"
                          >
                            {role.title}
                          </Link>
                          <span className="ml-2 type-numeric text-xs font-medium text-text-muted">
                            {role.soc}
                          </span>
                        </td>
                        <td className="table-cell px-3 text-right type-numeric">
                          {role.certified.toLocaleString("en-US")}
                        </td>
                        <td className="table-cell px-3 text-right type-numeric text-text-secondary">
                          {role.sharePct}%
                        </td>
                        <td className="table-cell px-3 text-right type-numeric font-semibold">
                          {formatUsd(role.medianSalary)}
                        </td>
                        <td className="table-cell px-3 text-right type-numeric text-text-secondary">
                          {role.modeledCount > 0 ? `${role.belowEst2027L1Pct}%` : "—"}
                        </td>
                        <td className="table-cell text-right">
                          <Link
                            href={`/?soc=${role.mapSoc}.00${topLoc ? `&state=${topLoc.state}&fips=${topLoc.fips}` : ""}#wage-map-section`}
                            prefetch={false}
                            className="inline-flex items-center gap-1 font-semibold text-brand-primary hover:underline whitespace-nowrap"
                          >
                            Map <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* Section 7: Top Worksite Counties */}
        {profile.topLocations.length > 0 && (
          <section aria-labelledby="top-locations-heading" className="space-y-3">
            <div>
              <h2 id="top-locations-heading" className="type-h2 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-brand-primary" aria-hidden="true" />
                Top Worksite Counties
              </h2>
              <p className="type-caption font-normal text-text-muted">
                Primary worksite locations across certified H-1B filings, with median base pay and modeled Feb 2027 exposure.
              </p>
            </div>
            <div className="card-container overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[660px] border-collapse text-left">
                  <thead>
                    <tr className="table-header-row">
                      <th className="px-4 py-2.5">County &amp; State</th>
                      <th className="px-3 py-2.5 text-right">Certified</th>
                      <th className="px-3 py-2.5 text-right">Share</th>
                      <th className="px-3 py-2.5 text-right">Median Base</th>
                      <th className="px-3 py-2.5 text-right">Est. 27 &lt; L1</th>
                      <th className="px-4 py-2.5 text-right">State</th>
                    </tr>
                  </thead>
                  <tbody className="bg-bg-surface">
                    {profile.topLocations.map((loc) => (
                      <tr key={loc.fips} className="hover:bg-bg-main transition-colors">
                        <td className="table-cell font-semibold text-text-primary">
                          <Link
                            href={`/?soc=${topRole ? topRole.mapSoc : "15-1252"}.00&state=${loc.state}&fips=${loc.fips}#wage-map-section`}
                            prefetch={false}
                            className="hover:text-brand-primary hover:underline"
                          >
                            {loc.county}, {loc.state}
                          </Link>
                        </td>
                        <td className="table-cell px-3 text-right type-numeric">
                          {loc.certified.toLocaleString("en-US")}
                        </td>
                        <td className="table-cell px-3 text-right type-numeric text-text-secondary">
                          {loc.sharePct}%
                        </td>
                        <td className="table-cell px-3 text-right type-numeric font-semibold">
                          {formatUsd(loc.medianSalary)}
                        </td>
                        <td className="table-cell px-3 text-right type-numeric text-text-secondary">
                          {loc.modeledCount > 0 ? `${loc.belowEst2027L1Pct}%` : "—"}
                        </td>
                        <td className="table-cell text-right">
                          {US_STATE_NAMES[loc.state] ? (
                            <Link
                              href={`/states/${loc.state.toLowerCase()}`}
                              prefetch={false}
                              className="font-semibold text-brand-primary hover:underline whitespace-nowrap"
                            >
                              {loc.state}
                            </Link>
                          ) : (
                            loc.state
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* Section 8: Employer-Specific FAQ */}
        <section aria-labelledby="employer-faq-heading" className="card-container p-5 sm:p-6 space-y-4">
          <h2 id="employer-faq-heading" className="type-h2">
            Frequently Asked Questions: {profile.name} H-1B
          </h2>
          <FaqAccordion items={faqs} />
        </section>

        {/* Related Legal Entities & Peer Sponsors */}
        {(profile.relatedEntities.length > 0 || peerLinks.length > 0) && (
          <section aria-label="Related legal entities and peer employers" className="card-container p-5 space-y-4">
            {profile.relatedEntities.length > 0 && (
              <div className="space-y-2">
                <h2 className="type-eyebrow text-text-muted">
                  Related Legal Entities (Separate FEINs — Not Merged)
                </h2>
                <div className="flex flex-wrap gap-2">
                  {profile.relatedEntities.map((rel) => (
                    <Link
                      key={rel.slug}
                      href={`/employers/${rel.slug}`}
                      prefetch={false}
                      className="rounded-[var(--radius-md)] border border-brand-primary-border bg-brand-primary-muted px-3 py-1.5 text-xs font-semibold text-brand-primary-hover hover:border-brand-primary transition-colors"
                    >
                      {rel.name}{" "}
                      <span className="type-numeric font-normal">
                        ({rel.certifiedCount.toLocaleString("en-US")})
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {peerLinks.length > 0 && (
              <div className={profile.relatedEntities.length > 0 ? "border-t border-border pt-3 space-y-2" : "space-y-2"}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="type-eyebrow text-text-muted">
                    Similar-Volume H-1B Sponsors
                  </h2>
                  <Link
                    href="/employers/directory"
                    prefetch={false}
                    className="text-xs font-semibold text-brand-primary hover:underline"
                  >
                    Browse all 1,000 employers →
                  </Link>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {peerLinks.map((peer) => (
                    <Link
                      key={peer.slug}
                      href={`/employers/${peer.slug}`}
                      prefetch={false}
                      className="rounded-[var(--radius-md)] border border-border bg-bg-main px-3 py-1.5 text-xs font-semibold text-text-primary hover:border-brand-primary hover:text-brand-primary transition-colors"
                    >
                      #{peer.rank} {peer.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Editorial Independence Notice */}
        <footer className="rounded-[var(--radius-md)] border border-border bg-bg-subtle p-4 flex items-start gap-3">
          <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-text-secondary" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-text-secondary">
            <strong className="text-text-primary">Editorial &amp; data independence:</strong> All metrics on this profile are computed programmatically from public U.S. Department of Labor Form ETA-9035 (LCA) disclosure files and OFLC prevailing wage datasets. No employer or sponsor can pay to alter, suppress, or edit filing statistics or modeled exposure figures.
          </p>
        </footer>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            buildBreadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Employers", path: "/employers" },
              { name: "Rankings", path: "/employers/directory" },
              { name: profile.name, path: `/employers/${profile.slug}` },
            ]),
            buildDatasetJsonLd({
              name: `${profile.name} H-1B LCA Filings & Wage Levels (${profile.coverage.periodLabel})`,
              description: `Certified H-1B LCA filing statistics, Wage Level I–IV mix, median base salary, filing intent, private survey usage, and modeled Feb 2027 wage-rule exposure for ${profile.name}.`,
              path: `/employers/${profile.slug}`,
              temporalCoverage: "2023-10-01/2026-06-30",
            }),
            {
              "@context": "https://schema.org",
              "@type": "ProfilePage",
              mainEntity: {
                "@type": "Organization",
                name: profile.name,
                ...(profile.hqCity && profile.hqState
                  ? {
                      address: {
                        "@type": "PostalAddress",
                        addressLocality: profile.hqCity,
                        addressRegion: profile.hqState,
                        addressCountry: "US",
                      },
                    }
                  : {}),
              },
              url: `${SITE_URL}/employers/${profile.slug}`,
            },
          ]),
        }}
      />

      <SiteFooter />
    </main>
  );
}
