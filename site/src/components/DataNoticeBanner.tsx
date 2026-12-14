"use client";

import { useState } from "react";
import { BadgeCheck, ExternalLink, X } from "lucide-react";

interface DataNoticeBannerProps {
  dolWageUrl: string;
}

export default function DataNoticeBanner({ dolWageUrl }: DataNoticeBannerProps) {
  const [showDataNotice, setShowDataNotice] = useState(true);

  if (!showDataNotice) return null;

  return (
    <div className="border-b border-emerald-200 bg-emerald-50" role="status" aria-label="Current wage data">
      <div className="relative max-w-7xl mx-auto flex flex-col gap-1 px-4 py-2 pr-12 sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:px-6 sm:py-3 sm:pr-6">
        <div className="flex items-start gap-2.5 sm:gap-3 text-emerald-950">
          <BadgeCheck className="mt-0.5 h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-emerald-700" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-bold leading-4 sm:text-[15px] sm:leading-5">
              Latest DOL-published wage data: OFLC reference dataset
            </p>
            <p className="text-[11px] font-medium leading-4 text-emerald-800 sm:text-sm sm:leading-5">
              Data series: 07/2026 - 06/2027. Employer filing data is historical.
            </p>
          </div>
        </div>
        <a
          href={dolWageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-6.5 inline-flex items-center gap-1 text-xs font-bold text-emerald-900 underline decoration-emerald-400 underline-offset-2 hover:text-emerald-700 sm:ml-0 sm:shrink-0 sm:text-sm"
        >
          View DOL source <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={() => setShowDataNotice(false)}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-emerald-800 transition-colors hover:bg-emerald-100 hover:text-emerald-950 sm:static sm:ml-2 sm:translate-y-0"
          aria-label="Dismiss wage data notice"
          title="Dismiss wage data notice"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
