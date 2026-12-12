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
      <div className="relative max-w-7xl mx-auto flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3 text-emerald-950">
          <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
          <div>
            <p className="text-sm font-bold leading-5 sm:text-[15px]">
              Latest DOL-published wage data: OFLC reference dataset
            </p>
            <p className="text-xs font-medium leading-5 text-emerald-800 sm:text-sm">
              Data series: 07/2026 - 06/2027. Employer filing data is historical.
            </p>
          </div>
        </div>
        <a
          href={dolWageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-8 inline-flex items-center gap-1 text-xs font-bold text-emerald-900 underline decoration-emerald-400 underline-offset-2 hover:text-emerald-700 sm:ml-0 sm:shrink-0 sm:text-sm"
        >
          View DOL source <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={() => setShowDataNotice(false)}
          className="absolute right-3 top-3 rounded-md p-1 text-emerald-800 transition-colors hover:bg-emerald-100 hover:text-emerald-950 sm:static sm:ml-2"
          aria-label="Dismiss wage data notice"
          title="Dismiss wage data notice"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
