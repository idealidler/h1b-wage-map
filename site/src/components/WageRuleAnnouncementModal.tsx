"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ExternalLink, X } from "lucide-react";
import {
  WAGE_RULE_2027_DATA_NOTICE,
  WAGE_RULE_2027_DESCRIPTION,
  WAGE_RULE_2027_DISCLAIMER,
  WAGE_RULE_2027_FEDERAL_REGISTER_URL,
  WAGE_RULE_2027_KEY_POINTS,
  WAGE_RULE_2027_OPEN_EVENT,
  WAGE_RULE_2027_PERCENTILES,
  WAGE_RULE_2027_STORAGE_KEY,
} from "@/lib/wageRule2027";

let dismissedInMemory = false;

function readDismissalFlag(): boolean {
  if (dismissedInMemory || typeof window === "undefined") return dismissedInMemory;
  try {
    if (window.localStorage.getItem(WAGE_RULE_2027_STORAGE_KEY) === "1") return true;
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
  try {
    if (window.sessionStorage.getItem(WAGE_RULE_2027_STORAGE_KEY) === "1") return true;
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
  return false;
}

function persistDismissalFlag(): void {
  dismissedInMemory = true;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(WAGE_RULE_2027_STORAGE_KEY, "1");
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
  try {
    window.sessionStorage.setItem(WAGE_RULE_2027_STORAGE_KEY, "1");
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
}

export default function WageRuleAnnouncementModal() {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const openDialog = useCallback(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setIsOpen(true);
  }, []);

  useEffect(() => {
    window.addEventListener(WAGE_RULE_2027_OPEN_EVENT, openDialog);
    let openTimer: number | undefined;

    if (!readDismissalFlag()) {
      openTimer = window.setTimeout(() => {
        if (!readDismissalFlag()) {
          openDialog();
        }
      }, 150);
    }

    return () => {
      window.removeEventListener(WAGE_RULE_2027_OPEN_EVENT, openDialog);
      if (openTimer !== undefined) {
        window.clearTimeout(openTimer);
      }
    };
  }, [openDialog]);

  const dismiss = useCallback(() => {
    persistDismissalFlag();
    setIsOpen(false);
    requestAnimationFrame(() => {
      previousFocusRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 50);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dismiss();
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [dismiss, isOpen]);

  const handleCheckWageLevel = () => {
    dismiss();
    if (pathname === "/") {
      requestAnimationFrame(() => {
        document.getElementById("wage-map-workspace")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      return;
    }
    router.push("/#wage-map-workspace");
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[200] flex items-end justify-center bg-[#0f172a]/55 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          onPointerDown={(event) => {
            if (event.target === event.currentTarget) {
              dismiss();
            }
          }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="wage-rule-2027-title"
            aria-describedby="wage-rule-2027-desc"
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="flex max-h-[88dvh] sm:max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl sm:rounded-[var(--radius-surface)] border border-[var(--border-strong)] bg-white shadow-[var(--shadow-floating)]"
          >
            {/* Dark Navy Header */}
            <div className="relative bg-[var(--foreground)] px-5 py-3 text-white sm:px-6 sm:py-3">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5 pr-2">
                  <span className="inline-flex items-center rounded-full border border-amber-400/35 bg-amber-400/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-200 sm:text-[11px]">
                    IMPORTANT H-1B UPDATE | 2027
                  </span>
                  <h2
                    id="wage-rule-2027-title"
                    className="text-lg font-bold leading-snug tracking-tight text-white sm:text-xl"
                  >
                    Major H-1B Wage Changes Effective February 9, 2027
                  </h2>
                </div>

                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={dismiss}
                  aria-label="Close announcement"
                  title="Close announcement"
                  className="-mr-1.5 -mt-1 flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:mr-0 sm:mt-0"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <p
                id="wage-rule-2027-desc"
                className="mt-1 text-xs font-medium leading-relaxed text-slate-300 sm:text-[13px]"
              >
                {WAGE_RULE_2027_DESCRIPTION}
              </p>
            </div>

            {/* Scrollable Content Body */}
            <div className="flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-4 py-3 sm:px-6 sm:py-3">
              {/* Visual Centerpiece: Wage Percentile Comparison */}
              <section
                aria-labelledby="percentile-comparison-heading"
                className="rounded-2xl border border-blue-200/80 bg-gradient-to-b from-[var(--brand-primary-muted)]/60 to-white p-2.5 sm:p-3"
              >
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <h3
                    id="percentile-comparison-heading"
                    className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--brand-primary)]"
                  >
                    Prevailing Wage Percentile Shift
                  </h3>
                  <div className="flex items-center gap-3 text-[11px] font-semibold text-[var(--foreground-muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-slate-300" aria-hidden="true" />
                      Current
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[var(--foreground)]">
                      <span className="h-2 w-2 rounded-full bg-[var(--brand-primary)]" aria-hidden="true" />
                      New (Feb 9, 2027)
                    </span>
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] bg-[var(--background-alt)] text-[10px] font-bold uppercase tracking-wider text-[var(--foreground-muted)] sm:text-[11px]">
                        <th scope="col" className="px-3 py-1.5 sm:px-4">
                          Wage Level
                        </th>
                        <th scope="col" className="px-3 py-1.5 text-right sm:px-4">
                          Current Percentile
                        </th>
                        <th scope="col" className="px-3 py-1.5 text-right sm:px-4">
                          New Percentile
                        </th>
                        <th scope="col" className="hidden px-4 py-1.5 sm:table-cell sm:w-36">
                          Shift
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)] text-xs sm:text-[13px]">
                      {WAGE_RULE_2027_PERCENTILES.map((row) => (
                        <tr key={row.level} className="hover:bg-[var(--background-alt)]/60">
                          <td className="px-3 py-1.5 font-bold text-[var(--foreground)] sm:px-4">
                            {row.level}
                          </td>
                          <td className="px-3 py-1.5 text-right font-mono font-semibold text-[var(--foreground-muted)] sm:px-4">
                            {row.currentLabel}
                          </td>
                          <td className="px-3 py-1.5 text-right font-mono font-bold text-[var(--brand-primary)] sm:px-4">
                            {row.newLabel}
                          </td>
                          <td className="hidden px-4 py-1.5 sm:table-cell">
                            <div
                              className="relative h-2 w-full rounded-full bg-slate-100"
                              aria-hidden="true"
                            >
                              <div
                                className="absolute inset-y-0 left-0 rounded-full bg-[var(--brand-primary)]"
                                style={{ width: `${row.newValue}%` }}
                              />
                              <div
                                className="absolute inset-y-0 left-0 rounded-full bg-slate-300"
                                style={{ width: `${row.currentValue}%` }}
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Key Takeaways + Current Wage Data Notice */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-[0.9fr_1.2fr] md:items-start md:gap-4">
                <section aria-labelledby="rule-key-points-heading" className="space-y-1.5">
                  <h3
                    id="rule-key-points-heading"
                    className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--foreground-muted)]"
                  >
                    Key Takeaways
                  </h3>
                  <ul className="space-y-1.5 text-xs leading-snug text-[var(--foreground-muted)] sm:text-[12.5px]">
                    {WAGE_RULE_2027_KEY_POINTS.map((point) => (
                      <li key={point.title} className="flex items-start gap-2">
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand-primary)]"
                          aria-hidden="true"
                        />
                        <span>
                          <strong className="font-bold text-[var(--foreground)]">{point.title}</strong>{" "}
                          {point.body}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section
                  aria-labelledby="wage-data-notice-heading"
                  className="space-y-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--background-alt)]/80 px-3 py-2 text-[10.5px] leading-[1.38] text-[var(--foreground-muted)]"
                >
                  <h3
                    id="wage-data-notice-heading"
                    className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--foreground)]"
                  >
                    {WAGE_RULE_2027_DATA_NOTICE.heading}
                  </h3>
                  <p>{WAGE_RULE_2027_DATA_NOTICE.intro}</p>
                  <p>
                    {WAGE_RULE_2027_DATA_NOTICE.effectiveDateLead}
                    <strong className="font-bold text-[var(--foreground)]">
                      {WAGE_RULE_2027_DATA_NOTICE.effectiveDateHighlight}
                    </strong>
                    {WAGE_RULE_2027_DATA_NOTICE.effectiveDateTail}
                  </p>
                  <p>{WAGE_RULE_2027_DATA_NOTICE.interimNote}</p>
                  <p>
                    <strong className="font-bold text-[var(--foreground)]">
                      {WAGE_RULE_2027_DATA_NOTICE.caveatLabel}
                    </strong>{" "}
                    {WAGE_RULE_2027_DATA_NOTICE.caveatBody}
                  </p>
                </section>
              </div>

              {/* Clarification Disclaimer */}
              <p className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2 text-[11px] font-medium leading-snug text-amber-950">
                {WAGE_RULE_2027_DISCLAIMER}
              </p>
            </div>

            {/* Sticky Action Footer */}
            <div className="flex flex-col-reverse gap-2 border-t border-[var(--border-subtle)] bg-[var(--background-alt)] px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between sm:gap-2.5 sm:px-6 sm:py-2.5">
              <a
                href={WAGE_RULE_2027_FEDERAL_REGISTER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-white px-4 py-2 text-xs font-bold text-[var(--foreground)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] sm:text-sm"
              >
                Learn More
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={handleCheckWageLevel}
                className="btn-primary !py-2.5 !px-5 text-xs font-bold sm:text-sm gap-2"
              >
                Check Your Wage Level
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
