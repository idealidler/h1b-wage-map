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
      <div className="relative max-w-7xl mx-auto flex flex-row items-center justify-between gap-2 px-4 py-1.5 pr-12 sm:px-6 sm:py-2 sm:pr-6">
        <div className="flex min-w-0 items-center gap-2 text-emerald-950">
          <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <p className="truncate text-[11px] font-semibold leading-4 sm:text-xs">
            <span>DOL OFLC Wage Data (07/2026–06/2027)</span>
            <span className="hidden md:inline text-emerald-800"> &middot; Employer filing data is historical.</span>
          </p>
        </div>
        <a
          href={dolWageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-emerald-900 underline decoration-emerald-400 underline-offset-2 hover:text-emerald-700 sm:text-xs"
        >
          DOL source <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={() => setShowDataNotice(false)}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-emerald-800 transition-colors hover:bg-emerald-100 hover:text-emerald-950 sm:static sm:ml-1 sm:min-h-[32px] sm:min-w-[32px] sm:translate-y-0"
          aria-label="Dismiss wage data notice"
          title="Dismiss wage data notice"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
