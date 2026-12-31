import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import Breadcrumbs from "@/components/Breadcrumbs";
import TableSearchFilter from "@/components/TableSearchFilter";
import { ALL_STATE_CODES, US_STATE_NAMES } from "@/lib/seoData";
import { buildPageMetadata } from "@/lib/seoMetadata";
import { TOP_CITIES, TOP_H1B_STATES } from "@/lib/seoContent";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/seoSchemas";

export const metadata: Metadata = buildPageMetadata({
  title: "H-1B Wage Levels by State (2026–27)",
  description:
    "Compare H-1B Level 1–4 prevailing wage thresholds across all 50 states & D.C. Explore county-level DOL OFLC 2026–27 medians for top sponsored SOC roles.",
  path: "/states",
});

export default function StatesIndexPage() {
  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />

      <div className="page-container-narrow py-8 sm:py-10 flex-grow flex flex-col gap-6">
        <header className="border-b border-border pb-6 space-y-3">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Wages by State" }]} />
          <div>
          <div className="flex items-center gap-2 type-caption font-semibold text-brand-primary mb-1.5">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            State directory · OFLC 07/2026–06/2027
          </div>
          <h1 className="type-h1">
            H-1B Wage Levels by State
          </h1>
          <p className="mt-2 max-w-2xl type-body text-text-muted">
            Select any U.S. state or Washington, D.C. to explore county prevailing wage thresholds and popular H-1B occupation medians.
          </p>
          </div>
        </header>

        <section aria-label="Popular states and metro hubs" className="card-container p-4 sm:p-5 space-y-3">
          <div>
            <h2 className="type-eyebrow text-text-muted">
              Top H-1B states
            </h2>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {TOP_H1B_STATES.map((code) => (
                <Link
                  key={code}
                  href={`/states/${code.toLowerCase()}`}
                  prefetch={false}
                  className="rounded-lg border border-brand-primary-border bg-brand-primary-muted px-3 py-1.5 type-caption font-semibold text-brand-primary-hover transition-colors hover:border-brand-primary"
                >
                  {US_STATE_NAMES[code]} ({code})
                </Link>
              ))}
            </div>
          </div>
          <div className="border-t border-border pt-3">
            <h2 className="type-eyebrow text-text-muted">
              Featured Metro / County Guides
            </h2>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {TOP_CITIES.map((city) => (
                <Link
                  key={city.slug}
                  href={`/cities/${city.slug}`}
                  prefetch={false}
                  className="rounded-lg border border-border bg-bg-main px-2.5 py-1 type-caption font-semibold text-text-primary transition-colors hover:border-brand-primary hover:text-brand-primary"
                >
                  {city.city}, {city.state}
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section aria-label="U.S. states list" className="space-y-3">
          <TableSearchFilter
            targetSelector="[data-state-card]"
            label="Filter states by name or abbreviation"
            placeholder="Filter states (e.g. Texas, WA, New York)"
            totalCount={ALL_STATE_CODES.length}
            itemNoun={["jurisdiction", "jurisdictions"]}
            emptyMessage="No matching state found. Try a full state name or 2-letter code (e.g. CA, TX, DC)."
          />
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
            {ALL_STATE_CODES.map((code) => (
              <Link
                key={code}
                href={`/states/${code.toLowerCase()}`}
                prefetch={false}
                data-state-card="true"
                data-search-text={`${US_STATE_NAMES[code]} ${code}`}
                className="group card-container flex items-center justify-between gap-2 px-4 py-3 transition-colors hover:border-brand-primary"
              >
                <span className="flex items-center gap-2.5">
                  <span className="rounded-md border border-border bg-bg-subtle px-2 py-0.5 tabular-nums type-caption font-semibold text-text-muted-strong group-hover:border-brand-primary-border group-hover:bg-brand-primary-muted group-hover:text-brand-primary-hover">
                    {code}
                  </span>
                  <span className="type-body-sm font-semibold text-text-primary group-hover:text-brand-primary">
                    {US_STATE_NAMES[code]}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand-primary" aria-hidden="true" />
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
              { name: "Wages by State", path: "/states" },
            ]),
            buildCollectionPageJsonLd({
              name: "H-1B Wage Levels by State (2026–27)",
              description:
                "Directory of all 50 U.S. states and Washington, D.C. with county-level H-1B Level I–IV prevailing wage medians from official DOL OFLC 2026–27 data.",
              path: "/states",
            }),
          ]),
        }}
      />

      <SiteFooter />
    </main>
  );
}
