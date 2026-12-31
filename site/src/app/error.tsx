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
    <main id="main-content" tabIndex={-1} className="dashboard-canvas min-h-dvh flex flex-col font-sans">
      <Navbar />
      <div className="max-w-xl mx-auto px-4 py-20 flex-grow flex items-center justify-center w-full">
        <div className="w-full card-container p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-error-border bg-error-bg text-error-text">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="type-h2">Something went wrong</h1>
          <p className="mt-2 type-body-sm text-text-muted leading-relaxed">
            An unexpected error interrupted this view. Try reloading the section or return to the main wage map.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={reset} className="btn-primary">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
            <Link href="/" prefetch={false} className="btn-secondary">
              Go to Wage Map
            </Link>
          </div>
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}
