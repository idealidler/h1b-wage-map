import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Info, MapPin } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import Breadcrumbs from "@/components/Breadcrumbs";
import {
  TOP_SOCS,
  getStateTopSocSummaries,
  readWageDataset,
} from "@/lib/seoData";
import { TOP_CITIES } from "@/lib/seoContent";
import { buildPageMetadata } from "@/lib/seoMetadata";
import { buildBreadcrumbJsonLd, buildDatasetJsonLd } from "@/lib/seoSchemas";

export const dynamicParams = false;

export function generateStaticParams() {
  return TOP_CITIES.map((city) => ({ slug: city.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const city = TOP_CITIES.find((c) => c.slug === slug);
  if (!city) return {};
  return buildPageMetadata({
    title: city.shortTitle,
    description: `${city.descriptionNote} H-1B Level 1–4 wages for top 20 SOC codes. Compare 2026–27 DOL OFLC vs. Est. Feb 2027 & ${city.state} medians.`,
    path: `/cities/${city.slug}`,
  });
}

export default async function CityWagePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const city = TOP_CITIES.find((c) => c.slug === slug);
  if (!city) notFound();

  const stateSummaries = getStateTopSocSummaries(city.state, 20);
  const stateSummaryBySoc = new Map(stateSummaries.map((s) => [s.soc, s]));

  const rows = TOP_SOCS.slice(0, 20)
    .map((item) => {
      const cur = readWageDataset(item.soc, "current")[city.fips];
      const proj = readWageDataset(item.soc, "projected")[city.fips];
      if (!cur || cur[0] <= 0) return null;
      const stMedianL2 = stateSummaryBySoc.get(item.soc)?.medianL2 ?? 0;
      const diffVsStatePct = stMedianL2 > 0 ? Math.round(((cur[1] - stMedianL2) / stMedianL2) * 1000) / 10 : 0;
      return {
        soc: item.soc,
        title: item.title,
        filings: item.filings,
        l1: cur[0],
        l2: cur[1],
        l3: cur[2],
        l4: cur[3],
        projL2: proj?.[1] ?? 0,
        stMedianL2,
        diffVsStatePct,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  const swe = rows.find((r) => r.soc === "15-1252") ?? rows[0];
  const otherCities = TOP_CITIES.filter((c) => c.slug !== city.slug).slice(0, 6);

  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />

      <div className="page-container-narrow py-8 sm:py-10 flex-grow flex flex-col gap-7">
        <header className="border-b border-border pb-6 space-y-4">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: city.stateName, href: `/states/${city.state.toLowerCase()}` },
              { label: city.city },
            ]}
          />

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 type-caption font-semibold text-brand-primary tabular-nums">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {city.county}, {city.state} (FIPS {city.fips}) · OFLC 2026–27
              </p>
              <h1 className="mt-1 type-h1">
                {city.city} H-1B Prevailing Wages
              </h1>
              <p className="mt-2 max-w-2xl type-body-sm text-text-muted leading-relaxed">
                Active 2026–27 DOL OFLC Level I–IV wage thresholds and modeled Est. Feb 2027 projections for <strong className="text-text-primary">{city.metroLabel}</strong> ({city.county}, {city.state}), compared against the {city.stateName} statewide median.
              </p>
            </div>
            <Link
              href={`/?soc=15-1252.00&state=${city.state}&fips=${city.fips}#wage-map-section`}
              prefetch={false}
              className="btn-primary whitespace-nowrap self-start sm:self-auto"
            >
              Open {city.city} on Map
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {swe && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 pt-1">
              {[
                { label: "Level I (1×)", value: swe.l1, badgeClass: "badge-l1" },
                { label: "Level II (2×)", value: swe.l2, badgeClass: "badge-l2" },
                { label: "Level III (3×)", value: swe.l3, badgeClass: "badge-l3" },
                { label: "Level IV (4×)", value: swe.l4, badgeClass: "badge-l4" },
              ].map((stat) => (
                <div key={stat.label} className="card-metric">
                  <span className={`badge ${stat.badgeClass}`}>{stat.label}</span>
                  <p className="mt-2 type-stat text-text-primary">
                    ${stat.value.toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}

          {swe && swe.stMedianL2 > 0 && (
            <p className="alert alert-info">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-info-text" aria-hidden="true" />
              <span className="text-text-primary">
                <strong>vs. {city.stateName} median ({swe.soc} {swe.title}):</strong> {city.county} Level II is{" "}
                <strong className="tabular-nums">${swe.l2.toLocaleString()}</strong> vs. {city.stateName}&apos;s county median of{" "}
                <strong className="tabular-nums">${swe.stMedianL2.toLocaleString()}</strong> (
                <span className="tabular-nums font-bold">
                  {swe.diffVsStatePct >= 0 ? `+${swe.diffVsStatePct}%` : `${swe.diffVsStatePct}%`}
                </span>
                ).{" "}
                {swe.projL2 > 0 && (
                  <>
                    Modeled Est. Feb 2027 Level II: <strong className="tabular-nums text-brand-primary">${swe.projL2.toLocaleString()}</strong>.
                  </>
                )}
              </span>
            </p>
          )}
        </header>

        {/* Top 20 SOC Codes in Metro */}
        <section aria-labelledby="city-socs-heading" className="space-y-3">
          <div>
            <h2 id="city-socs-heading" className="type-h2">
              Top 20 H-1B Occupations in {city.city} ({city.county})
            </h2>
            <p className="type-caption font-normal text-text-muted">
              Active 2026–27 Level I–IV thresholds alongside modeled Est. Feb 2027 Level II and difference vs. {city.stateName} median.
            </p>
          </div>
          <p className="type-caption sm:hidden">
            Scroll sideways to see all wage levels, state median comparison, and map links
          </p>
          <div className="card-container overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left">
                <thead>
                  <tr className="table-header-row">
                    <th className="whitespace-nowrap px-4 py-2.5">SOC &amp; Occupation</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right">L1</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right">L2 (26–27)</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right text-brand-primary">Est. 27 L2</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right">L3</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right">L4</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right">vs. {city.state} median</th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right">Map</th>
                  </tr>
                </thead>
                <tbody className="bg-bg-surface">
                  {rows.map((row) => (
                    <tr key={row.soc} className="hover:bg-bg-main transition-colors">
                      <td className="table-cell">
                        <Link href={`/soc/${row.soc}`} prefetch={false} className="font-semibold text-text-primary hover:text-brand-primary hover:underline">
                          {row.title}
                        </Link>
                        <span className="ml-2 whitespace-nowrap tabular-nums type-caption text-text-muted">
                          {row.soc}.00
                        </span>
                      </td>
                      <td className="table-cell px-3 text-right tabular-nums">${row.l1.toLocaleString()}</td>
                      <td className="table-cell px-3 text-right tabular-nums font-semibold">${row.l2.toLocaleString()}</td>
                      <td className="table-cell px-3 text-right tabular-nums font-semibold text-brand-primary">
                        {row.projL2 > 0 ? `$${row.projL2.toLocaleString()}` : "—"}
                      </td>
                      <td className="table-cell px-3 text-right tabular-nums">${row.l3.toLocaleString()}</td>
                      <td className="table-cell px-3 text-right tabular-nums">${row.l4.toLocaleString()}</td>
                      <td className="table-cell px-3 text-right tabular-nums type-caption text-text-muted">
                        {row.stMedianL2 > 0 ? (row.diffVsStatePct >= 0 ? `+${row.diffVsStatePct}%` : `${row.diffVsStatePct}%`) : "—"}
                      </td>
                      <td className="table-cell text-right">
                        <Link
                          href={`/?soc=${row.soc}.00&state=${city.state}&fips=${city.fips}#wage-map-section`}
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

        {/* Cross-Links to Other Metros */}
        <section aria-labelledby="other-cities-heading" className="card-container p-4 sm:p-5 space-y-2.5">
          <h2 id="other-cities-heading" className="type-eyebrow text-text-muted">
            Compare Other Major H-1B Tech Metros
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {otherCities.map((other) => (
              <Link
                key={other.slug}
                href={`/cities/${other.slug}`}
                prefetch={false}
                className="rounded-lg border border-border bg-bg-main px-3 py-1.5 type-caption font-semibold text-text-primary transition-colors hover:border-brand-primary hover:text-brand-primary"
              >
                {other.city}, {other.state}
              </Link>
            ))}
            <Link
              href="/wage-levels-explained"
              prefetch={false}
              className="rounded-lg border border-brand-primary-border bg-brand-primary-muted px-3 py-1.5 type-caption font-semibold text-brand-primary-hover transition-colors hover:border-brand-primary"
            >
              Level 1–4 Guide
            </Link>
            <Link
              href="/employers"
              prefetch={false}
              className="rounded-lg border border-border bg-bg-surface px-3 py-1.5 type-caption font-semibold text-text-primary transition-colors hover:border-brand-primary hover:text-brand-primary"
            >
              Find SOC by Employer
            </Link>
            <Link
              href="/wage-rule-2027"
              prefetch={false}
              className="rounded-lg border border-border bg-bg-surface px-3 py-1.5 type-caption font-semibold text-text-primary transition-colors hover:border-brand-primary hover:text-brand-primary"
            >
              Feb 9, 2027 Wage Rule
            </Link>
          </div>
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            buildBreadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: city.stateName, path: `/states/${city.state.toLowerCase()}` },
              { name: city.city, path: `/cities/${city.slug}` },
            ]),
            buildDatasetJsonLd({
              name: `${city.city} (${city.county}, ${city.state}) H-1B Prevailing Wages (2026–2027)`,
              description: `Official DOL OFLC 2026–27 Level I–IV prevailing wage thresholds and Est. Feb 2027 projections for top 20 H-1B SOC codes in ${city.county}, ${city.state}.`,
              path: `/cities/${city.slug}`,
              spatialCoverage: `${city.county}, ${city.stateName}, United States`,
            }),
          ]),
        }}
      />

      <SiteFooter />
    </main>
  );
}
