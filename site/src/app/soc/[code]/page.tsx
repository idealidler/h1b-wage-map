import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Briefcase, Info } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import Breadcrumbs from "@/components/Breadcrumbs";
import TableSearchFilter from "@/components/TableSearchFilter";
import SortableTableControls, { type SortColumnOption } from "@/components/SortableTable";
import { TOP_SOCS, US_STATE_NAMES, getSocPageData } from "@/lib/seoData";
import { buildPageMetadata, buildSocMeta } from "@/lib/seoMetadata";
import { SOC_ROLE_ALIASES, TOP_CITIES, TOP_H1B_STATES } from "@/lib/seoContent";
import { buildBreadcrumbJsonLd, buildDatasetJsonLd } from "@/lib/seoSchemas";

export const dynamicParams = false;

const SOC_STATE_SORT_COLUMNS: SortColumnOption[] = [
  { key: "name", label: "State", type: "text", defaultDir: "asc" },
  { key: "l1", label: "L1", type: "number", defaultDir: "desc" },
  { key: "l2", label: "L2 (26–27)", type: "number", defaultDir: "desc" },
  { key: "projl2", label: "Est. 27 L2", type: "number", defaultDir: "desc" },
  { key: "l3", label: "L3", type: "number", defaultDir: "desc" },
  { key: "l4", label: "L4", type: "number", defaultDir: "desc" },
];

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
  const { title, description } = buildSocMeta(entry.soc, entry.title);
  return buildPageMetadata({
    title,
    description,
    path: `/soc/${entry.soc}`,
  });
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
  const roleAliases = SOC_ROLE_ALIASES[data.soc];
  const majorGroup = data.soc.slice(0, 2);
  const relatedSocs = TOP_SOCS.filter((item) => item.soc !== data.soc && item.soc.startsWith(`${majorGroup}-`)).slice(0, 6);
  const fallbackRelated =
    relatedSocs.length >= 4
      ? relatedSocs
      : [...relatedSocs, ...TOP_SOCS.filter((item) => item.soc !== data.soc && !relatedSocs.includes(item))].slice(0, 6);

  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />

      <div className="page-container-narrow py-8 sm:py-10 flex-grow flex flex-col gap-7">
        <header className="border-b border-border pb-6 space-y-4">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "SOC Codes", href: "/soc" },
              { label: `${data.soc} ${data.title}` },
            ]}
          />

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 type-caption font-semibold text-brand-primary tabular-nums">
                <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                SOC {data.soc}.00 · {data.filings.toLocaleString()} historical LCA filings
              </p>
              <h1 className="mt-1 type-h1">
                {data.title} (SOC {data.soc}) H-1B Wages
              </h1>
              <p className="mt-2 max-w-2xl type-body-sm text-text-muted leading-relaxed">
                National and state-by-state H-1B prevailing wage thresholds across {data.totalValidCounties.toLocaleString()} U.S. counties (active DOL OFLC 07/2026–06/2027 series).
              </p>
              {roleAliases && (
                <p className="mt-1.5 max-w-2xl type-caption font-normal leading-relaxed text-text-muted">
                  <strong className="text-text-primary">Common job titles filed under {data.soc}:</strong> {roleAliases}. Always confirm exact duties against O*NET / Form ETA-9035.
                </p>
              )}
            </div>
            <Link
              href={`/?soc=${data.soc}.00${topCounty ? `&state=${topCounty.state}&fips=${topCounty.fips}` : ""}#wage-map-section`}
              prefetch={false}
              className="btn-primary whitespace-nowrap self-start sm:self-auto"
            >
              Open on Wage Map
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 pt-1">
            {([
              { label: "Level I (1×)", badgeClass: "badge-l1" },
              { label: "Level II (2×)", badgeClass: "badge-l2" },
              { label: "Level III (3×)", badgeClass: "badge-l3" },
              { label: "Level IV (4×)", badgeClass: "badge-l4" },
            ] as const).map((tier, idx) => (
              <div key={tier.label} className="card-metric">
                <span className={`badge ${tier.badgeClass}`}>{tier.label}</span>
                <p className="mt-2 type-stat text-text-primary">
                  ${data.nationalMedian[idx].toLocaleString()}
                </p>
                <p className="mt-0.5 tabular-nums type-caption font-semibold text-brand-primary">
                  Est. 2027: ${data.projectedMedian[idx].toLocaleString()}
                </p>
              </div>
            ))}
          </div>

          <p className="alert alert-warning">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning-text" aria-hidden="true" />
            <span>
              <strong>Estimate notice:</strong> Median cards show unweighted U.S. county medians. &ldquo;Est. 2027&rdquo; values are modeled projections from DOL FR Doc. 2026-25225, not official DOL dollar figures.{" "}
              <Link href="/wage-rule-2027" prefetch={false} className="font-semibold text-brand-primary underline underline-offset-2">
                Read methodology
              </Link>
            </span>
          </p>
        </header>

        {/* Top 15 Highest-Wage Counties */}
        <section aria-labelledby="soc-top-counties-heading" className="space-y-3">
          <div>
            <h2 id="soc-top-counties-heading" className="type-h2">
              Highest-Threshold Counties (Sorted by Level II)
            </h2>
            <p className="type-caption font-normal text-text-muted">
              Top 15 U.S. counties with the highest current 2026–27 prevailing wage floors for {data.title}.
            </p>
          </div>
          <p className="type-caption sm:hidden">
            Scroll sideways to see all wage levels and map links
          </p>
          <div className="card-container overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[660px] border-collapse text-left">
                <thead>
                  <tr className="table-header-row">
                    <th className="px-4 py-2.5">County &amp; State</th>
                    <th className="px-3 py-2.5 text-right">L1</th>
                    <th className="px-3 py-2.5 text-right">L2 (26–27)</th>
                    <th className="px-3 py-2.5 text-right text-brand-primary">Est. 27 L2</th>
                    <th className="px-3 py-2.5 text-right">L3</th>
                    <th className="px-3 py-2.5 text-right">L4</th>
                    <th className="px-4 py-2.5 text-right">Map</th>
                  </tr>
                </thead>
                <tbody className="bg-bg-surface">
                  {data.topCounties.map((row) => (
                    <tr key={row.fips} className="hover:bg-bg-main transition-colors">
                      <td className="table-cell font-semibold text-text-primary">
                        {row.county}, {row.state}
                      </td>
                      <td className="table-cell px-3 text-right tabular-nums">${row.l1.toLocaleString()}</td>
                      <td className="table-cell px-3 text-right tabular-nums font-semibold">${row.l2.toLocaleString()}</td>
                      <td className="table-cell px-3 text-right tabular-nums font-semibold text-brand-primary">
                        {row.projL2 > 0 ? `$${row.projL2.toLocaleString()}` : "—"}
                      </td>
                      <td className="table-cell px-3 text-right tabular-nums">${row.l3.toLocaleString()}</td>
                      <td className="table-cell px-3 text-right tabular-nums">${row.l4.toLocaleString()}</td>
                      <td className="table-cell text-right">
                        <Link
                          href={`/?soc=${data.soc}.00&state=${row.state}&fips=${row.fips}#wage-map-section`}
                          prefetch={false}
                          className="inline-flex items-center gap-1 font-semibold text-brand-primary hover:underline whitespace-nowrap"
                        >
                          Open <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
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
            <h2 id="soc-states-heading" className="type-h2">
              {data.title} Prevailing Wages by State
            </h2>
            <p className="type-caption font-normal text-text-muted">
              Unweighted median county thresholds per state, ranked by Level II.
            </p>
          </div>
          <TableSearchFilter
            key={data.soc}
            targetSelector="[data-soc-state-row]"
            label={`Filter states for SOC ${data.soc}`}
            placeholder="Filter by state or highest county (e.g. Texas, Santa Clara)"
            totalCount={data.stateRows.length}
            itemNoun={["jurisdiction", "jurisdictions"]}
            emptyMessage="No matching state or county found."
          />
          <SortableTableControls
            key={data.soc}
            tableId="soc-states-table"
            ariaLabel={`Sort states table for SOC ${data.soc}`}
            defaultKey="l2"
            defaultDir="desc"
            columns={SOC_STATE_SORT_COLUMNS}
          />
          <p className="type-caption sm:hidden">
            Scroll sideways to see all wage levels and highest county
          </p>
          <div className="card-container overflow-hidden">
            <div className="overflow-x-auto sm:max-h-[600px] sm:overflow-y-auto">
              <table id="soc-states-table" className="w-full min-w-[780px] border-collapse text-left">
                <thead className="sticky top-0 z-10 table-header-row">
                  <tr>
                    <th data-sort-col="name" aria-sort="none" className="px-4 py-2.5">State</th>
                    <th data-sort-col="l1" aria-sort="none" className="px-3 py-2.5 text-right">L1</th>
                    <th data-sort-col="l2" aria-sort="descending" className="px-3 py-2.5 text-right">L2</th>
                    <th data-sort-col="projl2" aria-sort="none" className="px-3 py-2.5 text-right text-brand-primary">Est. 27 L2</th>
                    <th data-sort-col="l3" aria-sort="none" className="px-3 py-2.5 text-right">L3</th>
                    <th data-sort-col="l4" aria-sort="none" className="px-3 py-2.5 text-right">L4</th>
                    <th className="px-4 py-2.5 text-right">Highest County (L2)</th>
                  </tr>
                </thead>
                <tbody className="bg-bg-surface">
                  {data.stateRows.map((row) => (
                    <tr
                      key={row.state}
                      data-soc-state-row="true"
                      data-search-text={`${row.stateName} ${row.state} ${row.highestL2County}`}
                      data-sort-name={row.stateName}
                      data-sort-l1={row.medianL1}
                      data-sort-l2={row.medianL2}
                      data-sort-projl2={row.projectedMedianL2}
                      data-sort-l3={row.medianL3}
                      data-sort-l4={row.medianL4}
                      className="hover:bg-bg-main transition-colors"
                    >
                      <td className="table-cell">
                        <Link
                          href={`/states/${row.state.toLowerCase()}`}
                          prefetch={false}
                          className="font-semibold text-text-primary hover:text-brand-primary hover:underline"
                        >
                          {row.stateName} ({row.state})
                        </Link>
                      </td>
                      <td className="table-cell px-3 text-right tabular-nums">${row.medianL1.toLocaleString()}</td>
                      <td className="table-cell px-3 text-right tabular-nums font-semibold">${row.medianL2.toLocaleString()}</td>
                      <td className="table-cell px-3 text-right tabular-nums font-semibold text-brand-primary">
                        {row.projectedMedianL2 > 0 ? `$${row.projectedMedianL2.toLocaleString()}` : "—"}
                      </td>
                      <td className="table-cell px-3 text-right tabular-nums">${row.medianL3.toLocaleString()}</td>
                      <td className="table-cell px-3 text-right tabular-nums">${row.medianL4.toLocaleString()}</td>
                      <td className="table-cell text-right">
                        <Link
                          href={`/?soc=${data.soc}.00&state=${row.state}&fips=${row.highestL2Fips}#wage-map-section`}
                          prefetch={false}
                          className="inline-flex items-center gap-1 font-medium text-text-primary hover:text-brand-primary hover:underline tabular-nums"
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
        {/* Related SOCs & Top State/Metro Links */}
        <section aria-label="Related occupations and locations" className="card-container p-4 sm:p-5 space-y-4">
          <div className="space-y-2">
            <h2 className="type-eyebrow text-text-muted">
              Related H-1B Occupations
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {fallbackRelated.map((item) => (
                <Link
                  key={item.soc}
                  href={`/soc/${item.soc}`}
                  prefetch={false}
                  className="rounded-lg border border-border bg-bg-main px-3 py-1.5 type-caption font-semibold text-text-primary tabular-nums transition-colors hover:border-brand-primary hover:text-brand-primary"
                >
                  {item.soc} · {item.title}
                </Link>
              ))}
            </div>
          </div>
          <div className="border-t border-border pt-3 space-y-2">
            <h2 className="type-eyebrow text-text-muted">
              Compare Top States &amp; Tech Metros
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {TOP_H1B_STATES.slice(0, 5).map((st) => (
                <Link
                  key={st}
                  href={`/states/${st.toLowerCase()}`}
                  prefetch={false}
                  className="rounded-lg border border-brand-primary-border bg-brand-primary-muted px-2.5 py-1 type-caption font-semibold text-brand-primary-hover transition-colors hover:border-brand-primary"
                >
                  {US_STATE_NAMES[st]}
                </Link>
              ))}
              {TOP_CITIES.slice(0, 5).map((c) => (
                <Link
                  key={c.slug}
                  href={`/cities/${c.slug}`}
                  prefetch={false}
                  className="rounded-lg border border-border bg-bg-surface px-2.5 py-1 type-caption font-semibold text-text-primary transition-colors hover:border-brand-primary hover:text-brand-primary"
                >
                  {c.city}
                </Link>
              ))}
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
              { name: "SOC Codes", path: "/soc" },
              { name: `${data.soc} ${data.title}`, path: `/soc/${data.soc}` },
            ]),
            buildDatasetJsonLd({
              name: `SOC ${data.soc}.00 (${data.title}) H-1B Prevailing Wages (2026–2027)`,
              description: `County and state-level H-1B Level I–IV prevailing wage thresholds for ${data.title} (SOC ${data.soc}.00) across ${data.totalValidCounties} U.S. counties.`,
              path: `/soc/${data.soc}`,
            }),
          ]),
        }}
      />

      <SiteFooter />
    </main>
  );
}
