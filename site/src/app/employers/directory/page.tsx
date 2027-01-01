import type { Metadata } from "next";
import Link from "next/link";
import { Building2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import Breadcrumbs from "@/components/Breadcrumbs";
import EmployerDirectoryTable from "@/components/employers/EmployerDirectoryTable";
import { getEmployerIndex, getEmployerManifest } from "@/lib/employers";
import { buildPageMetadata } from "@/lib/seoMetadata";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/seoSchemas";

export const metadata: Metadata = buildPageMetadata({
  title: "Top 1,000 H-1B Employers: Wages & Levels",
  description:
    "Browse the top 1,000 H-1B sponsors ranked by certified FY24–26 Q3 LCAs. Compare median base pay, Wage Level I–IV mix, surveys & Est. Feb 2027 exposure.",
  path: "/employers/directory",
});

export default function EmployerDirectoryPage() {
  const entries = getEmployerIndex();
  const manifest = getEmployerManifest();

  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />

      <div className="page-container py-8 sm:py-10 flex-grow flex flex-col gap-6">
        <header className="border-b border-border pb-6 space-y-3">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Employers", href: "/employers" },
              { label: "Top 1,000 Directory" },
            ]}
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-1.5 type-caption font-semibold text-brand-primary mb-1.5">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                {manifest?.periodLabel ?? "FY 2024 – FY 2026 Q3"} · H-1B Certified LCAs
              </p>
              <h1 className="type-h1">
                Top {entries.length.toLocaleString("en-US")} H-1B Employer Profiles
              </h1>
              <p className="mt-2 max-w-3xl type-body-sm text-text-secondary">
                Programmatic wage intelligence profiles covering{" "}
                <strong className="text-text-primary tabular-nums">
                  {manifest ? `${manifest.shareOfCertifiedPct}%` : "major share"}
                </strong>{" "}
                of all certified H-1B LCA filings ({manifest ? manifest.totalCertifiedTopN.toLocaleString("en-US") : "—"} filings) consolidated conservatively by DOL Employer FEIN. Looking for a smaller employer? Search all 141k+ employers on the{" "}
                <Link href="/employers" prefetch={false} className="font-semibold text-brand-primary hover:underline">
                  Employer SOC Lookup
                </Link>
                .
              </p>
            </div>
            <Link href="/employers" prefetch={false} className="btn-secondary btn-sm whitespace-nowrap self-start sm:self-auto">
              Search All 141k+ Employers
            </Link>
          </div>
        </header>

        <section aria-label="Filter and sort top employers">
          <EmployerDirectoryTable entries={entries} />
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            buildBreadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Employers", path: "/employers" },
              { name: "Top 1,000 Directory", path: "/employers/directory" },
            ]),
            buildCollectionPageJsonLd({
              name: "Top 1,000 H-1B Employers: Wages & Levels",
              description:
                "Directory of the top 1,000 U.S. H-1B sponsoring employers ranked by certified LCA volume in FY 2024–2026 Q3 with Wage Level I–IV distributions, median base salaries, and modeled Feb 2027 rule exposure.",
              path: "/employers/directory",
            }),
          ]),
        }}
      />

      <SiteFooter />
    </main>
  );
}
