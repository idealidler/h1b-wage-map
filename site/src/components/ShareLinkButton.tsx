"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Link as LinkIcon } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

export default function ShareLinkButton() {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(window.location.href);
      setStatus("copied");
      trackEvent("share_link_copied", { status: "copied", page_path: window.location.pathname });
    } catch {
      setStatus("error");
      trackEvent("share_link_copied", { status: "error", page_path: window.location.pathname });
    } finally {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = window.setTimeout(() => {
        resetTimerRef.current = null;
        setStatus("idle");
      }, 2000);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-live="polite"
      className={`btn-sm shrink-0 whitespace-nowrap ${
        status === "copied"
          ? "inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-success-text bg-success-text text-white font-semibold shadow-[var(--shadow-xs)] transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--color-focus-ring)]"
          : status === "error"
            ? "inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-error-border bg-error-bg text-error-text font-semibold shadow-[var(--shadow-xs)] transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--color-focus-ring)]"
            : "btn-secondary"
      }`}
    >
      {status === "copied" ? (
        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : status === "error" ? (
        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <LinkIcon className="w-3.5 h-3.5 shrink-0 text-text-muted" aria-hidden="true" />
      )}
      {status === "copied" ? "Link copied" : status === "error" ? "Copy unavailable" : "Share link"}
    </button>
  );
}
