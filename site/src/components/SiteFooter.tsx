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
    <footer className="bg-white border-t border-[var(--border-subtle)] mt-10 py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-[1.25fr_1fr_1.25fr]">
          {/* Brand & Data Context */}
          <div className="space-y-2.5">
            <Link href="/" prefetch={false} className="inline-flex items-center gap-2 text-sm font-bold text-[var(--foreground)]">
              <BrandMark className="h-6 w-6 shrink-0 rounded-md" />
              <span>
                H1B Wage<span className="text-[var(--foreground-muted)] font-medium">Map</span>
              </span>
            </Link>
            <p className="text-xs font-medium leading-relaxed text-[var(--foreground-muted)] max-w-xs">
              County-level H-1B prevailing wage thresholds and historical certified LCA filings using DOL OFLC data (07/2026–06/2027).
            </p>
          </div>

          {/* Tools & Official Resources */}
          <nav aria-label="Footer navigation" className="space-y-2.5">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--foreground)]">
              Tools &amp; Resources
            </h2>
            <ul className="space-y-1.5 text-xs font-medium text-[var(--foreground-muted)]">
              <li>
                <Link href="/" prefetch={false} className="hover:text-[var(--brand-primary)] transition-colors">
                  H-1B Wage Level Map
                </Link>
              </li>
              <li>
                <Link href="/employers" prefetch={false} className="hover:text-[var(--brand-primary)] transition-colors">
                  Employer LCA Search
                </Link>
              </li>
              <li>
                <Link href="/states" prefetch={false} className="hover:text-[var(--brand-primary)] transition-colors">
                  Wages by State (50 + DC)
                </Link>
              </li>
              <li>
                <Link href="/soc" prefetch={false} className="hover:text-[var(--brand-primary)] transition-colors">
                  Top 50 H-1B SOC Codes
                </Link>
              </li>
              <li>
                <Link href="/faq" prefetch={false} className="hover:text-[var(--brand-primary)] transition-colors">
                  FY 2027 &amp; FY 2028 FAQ
                </Link>
              </li>
              <li>
                <Link href="/wage-levels-explained" prefetch={false} className="hover:text-[var(--brand-primary)] transition-colors">
                  H-1B Wage Levels 1–4 Guide
                </Link>
              </li>
              <li>
                <Link
                  href={WAGE_RULE_2027_PAGE_PATH}
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 hover:text-[var(--brand-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] rounded-sm"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
                  <span>All about 2027 Wage Rule</span>
                </Link>
              </li>
              <li>
                <a
                  href="https://flag.dol.gov/wage-data/wage-search"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[var(--brand-primary)] transition-colors"
                >
                  DOL Wage Search (FLAG)
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </nav>

          {/* Popular SOC Shortcuts */}
          <nav aria-label="Popular SOC codes" className="space-y-2.5">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--foreground)]">
              Popular SOC Codes
            </h2>
            <ul className="space-y-1.5 text-xs font-medium text-[var(--foreground-muted)]">
              {POPULAR_SOCS.map((soc) => (
                <li key={soc.code}>
                  <Link
                    href={`/soc/${soc.short}`}
                    prefetch={false}
                    className="hover:text-[var(--brand-primary)] transition-colors inline-flex items-center gap-1.5"
                  >
                    <span className="font-mono text-[11px] text-[var(--foreground)]">{soc.short}</span>
                    <span>{soc.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Bottom Legal & Attribution Bar */}
        <div className="mt-8 pt-5 border-t border-[var(--border-subtle)] flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] font-medium text-[var(--foreground-muted)]">
            Not legal advice. Informational purposes only &mdash; verify current DOL guidance before filing.
          </p>
          <div className="flex items-center gap-3 text-xs font-medium text-[var(--foreground-muted)]">
            <span>Developed by Akshay Jain</span>
            <a
              href="https://www.linkedin.com/in/akshayjain128/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-[var(--foreground)] transition-colors"
              aria-label="LinkedIn profile"
            >
              <Linkedin className="w-4 h-4" aria-hidden="true" />
            </a>
            <a
              href="https://github.com/idealidler"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-[var(--foreground)] transition-colors"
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
