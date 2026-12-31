import type { Metadata } from "next";
import Link from "next/link";
import { MapPin } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Page Not Found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-screen flex flex-col font-sans">
      <Navbar />
      <div className="max-w-xl mx-auto px-4 py-20 flex-grow flex items-center justify-center w-full">
        <div className="w-full rounded-[var(--radius-surface)] border border-[var(--border-subtle)] bg-white p-8 text-center shadow-[var(--shadow-surface)]">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]">
            <MapPin className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">404</p>
          <h1 className="mt-1 text-2xl font-bold text-[var(--foreground)]">Page not found</h1>
          <p className="mt-2 text-sm font-medium text-[var(--foreground-muted)] leading-relaxed">
            The page you requested does not exist. Explore U.S. county prevailing wage levels or review the FY 2027 FAQ.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/" prefetch={false} className="btn-primary text-sm">
              Open Wage Map
            </Link>
            <Link href="/faq" prefetch={false} className="btn-secondary text-sm">
              Read FAQ
            </Link>
          </div>
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}
