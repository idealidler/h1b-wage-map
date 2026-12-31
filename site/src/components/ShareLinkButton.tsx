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
      className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg border px-3 py-1.5 min-h-[34px] text-xs font-semibold transition-colors shadow-[var(--shadow-xs)] ${
        status === "copied"
          ? "border-[var(--brand-success)] bg-[var(--brand-success)] text-white"
          : status === "error"
            ? "border-[var(--brand-warning)] bg-[var(--brand-warning-bg)] text-[var(--brand-warning)]"
            : "border-[var(--border-subtle)] bg-white text-[var(--foreground)] hover:border-[var(--border-strong)] hover:bg-[var(--background-alt)]"
      }`}
    >
      {status === "copied" ? (
        <Check className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
      ) : status === "error" ? (
        <AlertCircle className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
      ) : (
        <LinkIcon className="w-3.5 h-3.5 mr-1.5 text-[var(--foreground-muted)]" aria-hidden="true" />
      )}
      {status === "copied" ? "Link copied" : status === "error" ? "Copy unavailable" : "Share link"}
    </button>
  );
}
