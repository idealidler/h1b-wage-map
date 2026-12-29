"use client";

import { useState } from "react";
import { AlertCircle, Check, Link as LinkIcon } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

export default function ShareLinkButton() {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  const handleCopy = async () => {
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
      window.setTimeout(() => setStatus("idle"), 2000);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-live="polite"
      className={`btn-secondary shrink-0 whitespace-nowrap !py-2 !px-3.5 text-xs sm:text-sm font-bold transition-all duration-300 ${
        status === "copied"
          ? "!bg-[var(--brand-success)] !text-white !border-[var(--brand-success)] shadow-md"
          : status === "error"
            ? "!border-[var(--brand-warning)] !text-[var(--brand-warning)]"
            : ""
      }`}
    >
      {status === "copied" ? (
        <Check className="w-4 h-4 mr-1.5" aria-hidden="true" />
      ) : status === "error" ? (
        <AlertCircle className="w-4 h-4 mr-1.5" aria-hidden="true" />
      ) : (
        <LinkIcon className="w-4 h-4 mr-1.5 text-[var(--foreground-muted)]" aria-hidden="true" />
      )}
      {status === "copied" ? "Link copied!" : status === "error" ? "Copy unavailable" : "Share Link"}
    </button>
  );
}
