"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RotateCcw } from "lucide-react";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[APP_ERROR]", error);
  }, [error]);

  return (
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-screen flex flex-col font-sans">
      <Navbar />
      <div className="max-w-xl mx-auto px-4 py-20 flex-grow flex items-center justify-center w-full">
        <div className="w-full rounded-[var(--radius-surface)] border border-[var(--border-subtle)] bg-white p-8 text-center shadow-[var(--shadow-surface)]">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-[var(--brand-warning)]">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-[var(--foreground)]">Something went wrong</h1>
          <p className="mt-2 text-sm font-medium text-[var(--foreground-muted)] leading-relaxed">
            An unexpected error interrupted this view. Try reloading the section or return to the main wage map.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={reset} className="btn-primary inline-flex items-center gap-2 text-sm">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
            <Link href="/" prefetch={false} className="btn-secondary text-sm">
              Go to Wage Map
            </Link>
          </div>
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}
