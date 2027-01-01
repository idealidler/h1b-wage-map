import Link from "next/link";
import { ExternalLink, Github, Linkedin } from "lucide-react";
import BrandMark from "@/components/BrandMark";
import { WAGE_RULE_2027_PAGE_PATH } from "@/lib/wageRule2027";

const POPULAR_SOCS = [
  { code: "15-1252.00", short: "15-1252", title: "Software Developers" },
  { code: "15-2051.00", short: "15-2051", title: "Data Scientists" },
  { code: "15-1211.00", short: "15-1211", title: "Computer Systems Analysts" },
  { code: "17-2141.00", short: "17-2141", title: "Mechanical Engineers" },
];

export default function SiteFooter() {
  return (
    <footer className="bg-bg-surface border-t border-border mt-12 py-10">
      <div className="page-container">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-[1.4fr_1fr_1fr_1.15fr]">
          {/* Brand & Data Provenance */}
          <div className="space-y-3">
            <Link href="/" prefetch={false} className="type-h4 inline-flex items-center gap-2 font-bold text-text-primary rounded-[var(--radius-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
              <BrandMark className="h-6 w-6 shrink-0 rounded-[var(--radius-sm)]" />
              <span>
                H1B Wage<span className="text-text-muted font-medium">Map</span>
              </span>
            </Link>
            <p className="text-xs font-normal leading-relaxed text-text-muted max-w-xs">
              County-level H-1B prevailing wage thresholds and historical certified LCA filings using official U.S. DOL OFLC data (07/2026–06/2027 series).
            </p>
            <div className="flex flex-wrap gap-2 text-xs font-medium text-text-muted-strong">
              <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-border bg-bg-subtle px-2 py-0.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-success)]" aria-hidden="true" />
                Wages: OFLC 2026–27
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-border bg-bg-subtle px-2 py-0.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-brand-primary)]" aria-hidden="true" />
                LCAs: FY22–FY26 Q3
              </span>
            </div>
          </div>

          {/* Core Tools */}
          <nav aria-label="Footer tools navigation" className="space-y-2.5">
            <h2 className="type-label">
              Tools &amp; Directories
            </h2>
            <ul className="space-y-2 type-body-sm text-xs font-medium text-text-muted">
              <li>
                <Link href="/" prefetch={false} className="hover:text-brand-primary transition-colors">
                  H-1B Wage Level Map
                </Link>
              </li>
              <li>
                <Link href="/employers" prefetch={false} className="hover:text-brand-primary transition-colors">
                  Employer LCA Search
                </Link>
              </li>
              <li>
                <Link href="/employers/directory" prefetch={false} className="hover:text-brand-primary transition-colors">
                  Top 1,000 Employers
                </Link>
              </li>
              <li>
                <Link href="/lottery-odds-simulator" prefetch={false} className="hover:text-brand-primary transition-colors">
                  Lottery Odds Simulator
                </Link>
              </li>
              <li>
                <Link href="/states" prefetch={false} className="hover:text-brand-primary transition-colors">
                  Wages by State (50 + DC)
                </Link>
              </li>
              <li>
                <Link href="/soc" prefetch={false} className="hover:text-brand-primary transition-colors">
                  Top 50 H-1B SOC Codes
                </Link>
              </li>
            </ul>
          </nav>

          {/* Guides & Sources */}
          <nav aria-label="Footer guides and official sources" className="space-y-2.5">
            <h2 className="type-label">
              Guides &amp; Official Data
            </h2>
            <ul className="space-y-2 type-body-sm text-xs font-medium text-text-muted">
              <li>
                <Link href="/wage-levels-explained" prefetch={false} className="hover:text-brand-primary transition-colors">
                  Wage Levels 1–4 Guide
                </Link>
              </li>
              <li>
                <Link href={WAGE_RULE_2027_PAGE_PATH} prefetch={false} className="hover:text-brand-primary transition-colors">
                  2027 Wage Rule (Feb 9)
                </Link>
              </li>
              <li>
                <Link href="/faq" prefetch={false} className="hover:text-brand-primary transition-colors">
                  FY 2027 &amp; FY 2028 FAQ
                </Link>
              </li>
              <li>
                <a
                  href="https://flag.dol.gov/wage-data/wage-search"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-brand-primary transition-colors"
                >
                  DOL Wage Search (FLAG)
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </nav>

          {/* Popular SOC Shortcuts */}
          <nav aria-label="Popular SOC codes" className="space-y-2.5">
            <h2 className="type-label">
              Popular SOC Codes
            </h2>
            <ul className="space-y-2 type-body-sm text-xs font-medium text-text-muted">
              {POPULAR_SOCS.map((soc) => (
                <li key={soc.code}>
                  <Link
                    href={`/soc/${soc.short}`}
                    prefetch={false}
                    className="hover:text-brand-primary transition-colors inline-flex items-center gap-2"
                  >
                    <span className="type-numeric text-xs font-semibold text-text-primary whitespace-nowrap shrink-0">{soc.short}</span>
                    <span>{soc.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Bottom Legal & Attribution Bar */}
        <div className="mt-8 pt-5 border-t border-border flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-normal text-text-muted">
            Informational resource only &mdash; not legal advice. Confirm current DOL OFLC guidance and actual employer filings before submitting any petition.
          </p>
          <div className="flex items-center gap-3 text-xs font-medium text-text-muted shrink-0">
            <span>Built by Akshay Jain</span>
            <a
              href="https://www.linkedin.com/in/akshayjain128/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-text-muted hover:text-text-primary transition-colors rounded-[var(--radius-xs)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              aria-label="LinkedIn profile"
            >
              <Linkedin className="w-4 h-4" aria-hidden="true" />
            </a>
            <a
              href="https://github.com/idealidler"
              target="_blank"
              rel="noopener noreferrer"
              className="text-text-muted hover:text-text-primary transition-colors rounded-[var(--radius-xs)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              aria-label="GitHub profile"
            >
              <Github className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
