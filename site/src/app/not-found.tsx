import type { Metadata } from "next";
import Link from "next/link";
import { MapPin } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Page Not Found",
  robots: null,
  alternates: { canonical: null },
};

export default function NotFound() {
  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />
      <div className="max-w-xl mx-auto px-4 py-20 flex-grow flex items-center justify-center w-full">
        <div className="w-full card-container p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-brand-primary-border bg-brand-primary-muted text-brand-primary">
            <MapPin className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="type-eyebrow">404</p>
          <h1 className="mt-1 type-h2">Page not found</h1>
          <p className="mt-2 type-body-sm text-text-muted leading-relaxed">
            This page does not exist or may have moved. Use the links below to find county wage thresholds, look up employer filings, or browse guides.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Link href="/" prefetch={false} className="btn-primary">
              Open Wage Map
            </Link>
            <Link href="/employers" prefetch={false} className="btn-secondary">
              Employer SOC Lookup
            </Link>
          </div>
          <div className="mt-6 border-t border-border pt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 type-caption font-semibold text-brand-primary">
            <Link href="/states" prefetch={false} className="hover:underline">Wages by State</Link>
            <Link href="/soc" prefetch={false} className="hover:underline">Top 50 SOC Codes</Link>
            <Link href="/wage-levels-explained" prefetch={false} className="hover:underline">Wage Levels 1–4 Guide</Link>
            <Link href="/wage-rule-2027" prefetch={false} className="hover:underline">2027 Wage Rule</Link>
            <Link href="/faq" prefetch={false} className="hover:underline">FAQ</Link>
          </div>
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}
