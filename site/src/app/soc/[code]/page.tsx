import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Briefcase, Info } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import { TOP_SOCS, getSocPageData } from "@/lib/seoData";

export const dynamicParams = false;

export function generateStaticParams() {
  return TOP_SOCS.map((item) => ({ code: item.soc }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const normalized = code.replace(/\.00$/, "");
  const entry = TOP_SOCS.find((item) => item.soc === normalized);
  if (!entry) return {};
  return {
    title: `${entry.title} (SOC ${entry.soc}.00) H-1B Wage Levels (2026–2027)`,
    description: `Check U.S. H-1B Level I–IV prevailing wage thresholds for ${entry.title} (SOC ${entry.soc}.00) across 50 states and D.C. using official DOL OFLC 2026–27 data.`,
    alternates: { canonical: `/soc/${entry.soc}` },
  };
}

export default async function SocDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const normalized = code.replace(/\.00$/, "");
  const data = getSocPageData(normalized);
  if (!data) notFound();

  const topCounty = data.topCounties[0];

  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />

      <div className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-10 flex-grow flex flex-col gap-7">
        <header className="border-b border-[var(--border-subtle)] pb-6 space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
            <Link href="/soc" prefetch={false} className="inline-flex items-center gap-1.5 text-[var(--brand-primary)] hover:underline">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Top 50 SOCs
            </Link>
            <span className="text-slate-300" aria-hidden="true">&middot;</span>
            <Link href="/states" prefetch={false} className="text-[var(--foreground-muted)] hover:text-[var(--foreground)] hover:underline">
              Browse by State
            </Link>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">
                <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                SOC {data.soc}.00 &middot; {data.filings.toLocaleString()} Historical LCA Filings
              </p>
              <h1 className="mt-1 text-3xl font-bold tracking-[-0.02em] text-[var(--foreground)] sm:text-4xl">
                {data.title}
              </h1>
              <p className="mt-2 max-w-2xl text-sm font-medium leading-6 text-[var(--foreground-muted)]">
                National and state-by-state H-1B prevailing wage thresholds across {data.totalValidCounties.toLocaleString()} U.S. counties (active DOL OFLC 07/2026–06/2027 series).
              </p>
            </div>
            <Link
              href={`/?soc=${data.soc}.00${topCounty ? `&state=${topCounty.state}&fips=${topCounty.fips}` : ""}#wage-map-section`}
              prefetch={false}
              className="btn-primary whitespace-nowrap text-xs sm:text-sm gap-1.5 self-start sm:self-auto"
            >
              Open on Wage Map
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 pt-1">
            {(["Level I (1x)", "Level II (2x)", "Level III (3x)", "Level IV (4x)"] as const).map((label, idx) => (
              <div key={label} className="card-container px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--foreground-muted)]">
                  {label}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-[var(--foreground)]">
                  ${data.nationalMedian[idx].toLocaleString()}
                </p>
                <p className="mt-0.5 font-mono text-[11px] font-semibold text-[var(--brand-primary)]">
                  Est. 2027: ${data.projectedMedian[idx].toLocaleString()}
                </p>
              </div>
            ))}
          </div>

          <p className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/55 px-3 py-2 text-[11px] font-medium leading-relaxed text-amber-950">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
            <span>
              <strong>Estimate notice:</strong> Median cards show unweighted U.S. county medians. &ldquo;Est. 2027&rdquo; values are modeled projections from DOL FR Doc. 2026-25225, not official DOL dollar figures.{" "}
              <Link href="/wage-rule-2027" prefetch={false} className="font-bold text-[var(--brand-primary)] underline underline-offset-2">
                Read methodology
              </Link>
            </span>
          </p>
        </header>

        {/* Top 15 Highest-Wage Counties */}
        <section aria-labelledby="soc-top-counties-heading" className="space-y-3">
          <div>
            <h2 id="soc-top-counties-heading" className="text-lg font-bold text-[var(--foreground)] sm:text-xl">
              Highest-Threshold Counties (Sorted by Level II)
            </h2>
            <p className="text-xs font-medium text-[var(--foreground-muted)]">
              Top 15 U.S. counties with the highest current 2026–27 prevailing wage floors for {data.title}.
            </p>
          </div>
          <div className="card-container overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--background-alt)] text-[10px] font-bold uppercase tracking-wider text-[var(--foreground-muted)]">
                    <th className="px-4 py-2.5">County &amp; State</th>
                    <th className="px-3 py-2.5 text-right">Level I</th>
                    <th className="px-3 py-2.5 text-right">Level II</th>
                    <th className="px-3 py-2.5 text-right">Level III</th>
                    <th className="px-3 py-2.5 text-right">Level IV</th>
                    <th className="px-4 py-2.5 text-right">Map</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] bg-white">
                  {data.topCounties.map((row) => (
                    <tr key={row.fips} className="hover:bg-[var(--background-alt)]/50">
                      <td className="px-4 py-2.5 font-bold text-[var(--foreground)]">
                        {row.county}, {row.state}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono">${row.l1.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-[var(--brand-primary)]">${row.l2.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-right font-mono">${row.l3.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-right font-mono">${row.l4.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-right">
                        <Link
                          href={`/?soc=${data.soc}.00&state=${row.state}&fips=${row.fips}#wage-map-section`}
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

        {/* All States Comparison */}
        <section aria-labelledby="soc-states-heading" className="space-y-3">
          <div>
            <h2 id="soc-states-heading" className="text-lg font-bold text-[var(--foreground)] sm:text-xl">
              {data.title} Prevailing Wages by State
            </h2>
            <p className="text-xs font-medium text-[var(--foreground-muted)]">
              Unweighted median county thresholds per state, ranked by Level II.
            </p>
          </div>
          <div className="card-container overflow-hidden">
            <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
              <table className="w-full min-w-[660px] border-collapse text-left text-xs">
                <thead className="sticky top-0 z-10 border-b border-[var(--border-subtle)] bg-[var(--background-alt)] text-[10px] font-bold uppercase tracking-wider text-[var(--foreground-muted)]">
                  <tr>
                    <th className="px-4 py-2.5">State</th>
                    <th className="px-3 py-2.5 text-right">L1</th>
                    <th className="px-3 py-2.5 text-right">L2</th>
                    <th className="px-3 py-2.5 text-right">L3</th>
                    <th className="px-3 py-2.5 text-right">L4</th>
                    <th className="px-4 py-2.5 text-right">Highest County (L2)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] bg-white">
                  {data.stateRows.map((row) => (
                    <tr key={row.state} className="hover:bg-[var(--background-alt)]/50">
                      <td className="px-4 py-2.5">
                        <Link
                          href={`/states/${row.state.toLowerCase()}`}
                          prefetch={false}
                          className="font-bold text-[var(--foreground)] hover:text-[var(--brand-primary)] hover:underline"
                        >
                          {row.stateName} ({row.state})
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono">${row.medianL1.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-[var(--brand-primary)]">${row.medianL2.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-right font-mono">${row.medianL3.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-right font-mono">${row.medianL4.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-right">
                        <Link
                          href={`/?soc=${data.soc}.00&state=${row.state}&fips=${row.highestL2Fips}#wage-map-section`}
                          prefetch={false}
                          className="inline-flex items-center gap-1 font-medium text-[var(--foreground)] hover:text-[var(--brand-primary)] hover:underline"
                        >
                          {row.highestL2County} (${row.highestL2Value.toLocaleString()})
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
