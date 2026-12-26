import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, MapPin } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import {
  ALL_STATE_CODES,
  US_STATE_NAMES,
  getStateBenchmarkRows,
  getStateTopSocSummaries,
  medianNumber,
} from "@/lib/seoData";

export const dynamicParams = false;

export function generateStaticParams() {
  return ALL_STATE_CODES.map((code) => ({ state: code.toLowerCase() }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ state: string }>;
}): Promise<Metadata> {
  const { state } = await params;
  const code = state.toUpperCase();
  const stateName = US_STATE_NAMES[code];
  if (!stateName) return {};
  return {
    title: `${stateName} (${code}) H-1B Prevailing Wage Levels (2026–2027)`,
    description: `Check H-1B Level I–IV prevailing wage thresholds across ${stateName} counties using official DOL OFLC 2026–27 data for Software Developers and top sponsored SOC codes.`,
    alternates: { canonical: `/states/${code.toLowerCase()}` },
  };
}

export default async function StateWagePage({
  params,
}: {
  params: Promise<{ state: string }>;
}) {
  const { state } = await params;
  const code = state.toUpperCase();
  const stateName = US_STATE_NAMES[code];
  if (!stateName) notFound();

  const countyRows = getStateBenchmarkRows(code, "15-1252");
  const topSocs = getStateTopSocSummaries(code, 15);
  const medianL1 = medianNumber(countyRows.map((r) => r.l1));
  const medianL2 = medianNumber(countyRows.map((r) => r.l2));
  const medianL3 = medianNumber(countyRows.map((r) => r.l3));
  const medianL4 = medianNumber(countyRows.map((r) => r.l4));
  const topCounty = countyRows[0];

  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />

      <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-10 flex-grow flex flex-col gap-7">
        <header className="border-b border-[var(--border-subtle)] pb-6 space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
            <Link href="/states" prefetch={false} className="inline-flex items-center gap-1.5 text-[var(--brand-primary)] hover:underline">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All States
            </Link>
            <span className="text-slate-300" aria-hidden="true">&middot;</span>
            <Link href="/" prefetch={false} className="text-[var(--foreground-muted)] hover:text-[var(--foreground)] hover:underline">
              Interactive Wage Map
            </Link>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {code} &middot; Official DOL OFLC 2026–27 Data
              </p>
              <h1 className="mt-1 text-3xl font-bold tracking-[-0.02em] text-[var(--foreground)] sm:text-4xl">
                {stateName} H-1B Prevailing Wages
              </h1>
              <p className="mt-2 max-w-2xl text-sm font-medium leading-6 text-[var(--foreground-muted)]">
                Level I–IV prevailing wage thresholds across {countyRows.length.toLocaleString()} {stateName} count{countyRows.length === 1 ? "y" : "ies"} (active 07/2026–06/2027 series).
              </p>
            </div>
            <Link
              href={`/?soc=15-1252.00&state=${code}${topCounty ? `&fips=${topCounty.fips}` : ""}#wage-map-section`}
              prefetch={false}
              className="btn-primary whitespace-nowrap text-xs sm:text-sm gap-1.5 self-start sm:self-auto"
            >
              Open {code} on Wage Map
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {medianL1 > 0 && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 pt-1">
              {[
                { label: "Median Level I (1x)", value: medianL1 },
                { label: "Median Level II (2x)", value: medianL2 },
                { label: "Median Level III (3x)", value: medianL3 },
                { label: "Median Level IV (4x)", value: medianL4 },
              ].map((stat) => (
                <div key={stat.label} className="card-container px-4 py-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--foreground-muted)]">
                    {stat.label}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-[var(--foreground)]">
                    ${stat.value.toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
          <p className="text-[11px] font-medium text-[var(--foreground-muted)]">
            Median cards above use Software Developers (SOC 15-1252.00) as the state benchmark across counties with published OEWS data.
          </p>
        </header>

        {/* Top Sponsored SOCs in State */}
        <section aria-labelledby="state-socs-heading" className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 id="state-socs-heading" className="text-lg font-bold text-[var(--foreground)] sm:text-xl">
                Top H-1B Occupations in {stateName}
              </h2>
              <p className="text-xs font-medium text-[var(--foreground-muted)]">
                Statewide median thresholds across {stateName} counties for the 15 most-filed SOC codes.
              </p>
            </div>
            <Link href="/soc" prefetch={false} className="text-xs font-bold text-[var(--brand-primary)] hover:underline whitespace-nowrap">
              View all 50 SOCs
            </Link>
          </div>

          <div className="card-container overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--background-alt)] text-[10px] font-bold uppercase tracking-wider text-[var(--foreground-muted)]">
                    <th className="px-4 py-2.5">SOC &amp; Occupation</th>
                    <th className="px-3 py-2.5 text-right">L1 Median</th>
                    <th className="px-3 py-2.5 text-right">L2 Median</th>
                    <th className="px-3 py-2.5 text-right">L3 Median</th>
                    <th className="px-3 py-2.5 text-right">L4 Median</th>
                    <th className="px-4 py-2.5 text-right">Map</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] bg-white">
                  {topSocs.map((row) => (
                    <tr key={row.soc} className="hover:bg-[var(--background-alt)]/50">
                      <td className="px-4 py-2.5">
                        <Link href={`/soc/${row.soc}`} prefetch={false} className="font-bold text-[var(--foreground)] hover:text-[var(--brand-primary)] hover:underline">
                          {row.title}
                        </Link>
                        <span className="ml-2 font-mono text-[11px] text-[var(--foreground-muted)]">
                          {row.soc}.00
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-semibold">${row.medianL1.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-semibold">${row.medianL2.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-semibold">${row.medianL3.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-semibold">${row.medianL4.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-right">
                        <Link
                          href={`/?soc=${row.soc}.00&state=${code}#wage-map-section`}
                          prefetch={false}
                          className="inline-flex items-center gap-1 font-bold text-[var(--brand-primary)] hover:underline whitespace-nowrap"
                        >
                          Explore <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* County Breakdown for Software Developers (15-1252.00) */}
        <section aria-labelledby="state-counties-heading" className="space-y-3">
          <div>
            <h2 id="state-counties-heading" className="text-lg font-bold text-[var(--foreground)] sm:text-xl">
              {stateName} Counties — Software Developers (SOC 15-1252.00)
            </h2>
            <p className="text-xs font-medium text-[var(--foreground-muted)]">
              Sorted by Level II threshold (highest to lowest). Click any county to inspect live comparisons and Est. Feb 2027 projections on the map.
            </p>
          </div>

          <div className="card-container overflow-hidden">
            <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead className="sticky top-0 z-10 border-b border-[var(--border-subtle)] bg-[var(--background-alt)] text-[10px] font-bold uppercase tracking-wider text-[var(--foreground-muted)]">
                  <tr>
                    <th className="px-4 py-2.5">County</th>
                    <th className="px-3 py-2.5 text-right">Level I</th>
                    <th className="px-3 py-2.5 text-right">Level II</th>
                    <th className="px-3 py-2.5 text-right">Level III</th>
                    <th className="px-3 py-2.5 text-right">Level IV</th>
                    <th className="px-4 py-2.5 text-right">Map</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] bg-white">
                  {countyRows.map((row) => (
                    <tr key={row.fips} className="hover:bg-[var(--background-alt)]/50">
                      <td className="px-4 py-2.5 font-bold text-[var(--foreground)]">
                        {row.county}
                        <span className="ml-2 font-mono text-[10px] font-medium text-[var(--foreground-muted)]">
                          {row.fips}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono">${row.l1.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-[var(--brand-primary)]">${row.l2.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-right font-mono">${row.l3.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-right font-mono">${row.l4.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-right">
                        <Link
                          href={`/?soc=15-1252.00&state=${code}&fips=${row.fips}#wage-map-section`}
                          prefetch={false}
                          className="inline-flex items-center gap-1 font-bold text-[var(--brand-primary)] hover:underline whitespace-nowrap"
                        >
                          Open <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}
