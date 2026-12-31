import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Briefcase } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import Breadcrumbs from "@/components/Breadcrumbs";
import TableSearchFilter from "@/components/TableSearchFilter";
import { TOP_SOCS } from "@/lib/seoData";
import { buildPageMetadata } from "@/lib/seoMetadata";
import { FEATURED_SOC_CODES } from "@/lib/seoContent";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/seoSchemas";

export const metadata: Metadata = buildPageMetadata({
  title: "Top 50 H-1B SOC Codes & Wages (2026–27)",
  description:
    "Browse the 50 most-filed H-1B SOC codes by LCA volume. Compare national Level 1–4 prevailing wages, Est. Feb 2027 medians & state rankings.",
  path: "/soc",
});

export default function SocIndexPage() {
  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />

      <div className="page-container-narrow py-8 sm:py-10 flex-grow flex flex-col gap-6">
        <header className="border-b border-border pb-6 space-y-3">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Top 50 SOC Codes" }]} />
          <div>
          <div className="flex items-center gap-2 type-caption font-semibold text-brand-primary mb-1.5">
            <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
            Ranked by certified LCA filings (FY 2022–2026 Q3)
          </div>
          <h1 className="type-h1">
            Top 50 H-1B SOC Occupations
          </h1>
          <p className="mt-2 max-w-2xl type-body text-text-muted">
            Browse national and state-level prevailing wage benchmarks for the 50 most commonly filed H-1B occupation codes.
          </p>
          </div>
        </header>

        <section aria-label="Featured high-volume SOC codes" className="card-container p-4 sm:p-5 space-y-2.5">
          <h2 className="type-eyebrow text-text-muted">
            Most searched H-1B SOC codes
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {FEATURED_SOC_CODES.map((socCode) => {
              const entry = TOP_SOCS.find((item) => item.soc === socCode);
              if (!entry) return null;
              return (
                <Link
                  key={socCode}
                  href={`/soc/${socCode}`}
                  prefetch={false}
                  className="rounded-lg border border-brand-primary-border bg-brand-primary-muted px-3 py-1.5 type-caption font-semibold text-brand-primary-hover tabular-nums transition-colors hover:border-brand-primary"
                >
                  {socCode} · {entry.title}
                </Link>
              );
            })}
          </div>
        </section>

        <section aria-label="Top 50 SOC occupations" className="space-y-3">
          <TableSearchFilter
            targetSelector="[data-soc-card]"
            label="Filter top 50 SOC occupations"
            placeholder="Filter by job title or SOC code (e.g. Data, 15-1252)"
            totalCount={TOP_SOCS.length}
            itemNoun={["occupation", "occupations"]}
            emptyMessage="No matching code in the top 50 list. Search all 848 SOC codes on the Wage Map."
          />
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {TOP_SOCS.map((item, idx) => (
              <Link
                key={item.soc}
                href={`/soc/${item.soc}`}
                prefetch={false}
                data-soc-card="true"
                data-search-text={`${item.soc}.00 ${item.title}`}
                className="group card-container flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:border-brand-primary"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums type-caption font-semibold text-text-muted">
                      #{idx + 1}
                    </span>
                    <span className="badge badge-primary tabular-nums">
                      {item.soc}.00
                    </span>
                  </div>
                  <p className="mt-1 truncate type-body-sm font-semibold text-text-primary group-hover:text-brand-primary">
                    {item.title}
                  </p>
                  <p className="type-caption font-normal text-text-muted tabular-nums">
                    {item.filings.toLocaleString()} certified LCA filings
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand-primary" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            buildBreadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Top 50 SOC Codes", path: "/soc" },
            ]),
            buildCollectionPageJsonLd({
              name: "Top 50 H-1B SOC Codes & Wages (2026–27)",
              description:
                "Directory of the 50 most-filed H-1B SOC codes ranked by certified LCA volume with national and state-level prevailing wage benchmarks.",
              path: "/soc",
            }),
          ]),
        }}
      />

      <SiteFooter />
    </main>
  );
}
