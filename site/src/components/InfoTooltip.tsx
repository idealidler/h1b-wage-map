"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Info } from "lucide-react";

interface InfoTooltipProps {
  label: string;
  content: string;
  align?: "left" | "center" | "right";
  placement?: "top" | "bottom";
  className?: string;
}

/** Accessible hover/focus/tap tooltip explaining immigration or data terminology inline. */
export default function InfoTooltip({
  label,
  content,
  align = "center",
  placement = "top",
  className = "",
}: InfoTooltipProps) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pinned, setPinned] = useState(false);
  const id = useId();
  const rootRef = useRef<HTMLSpanElement>(null);

  const open = hovered || focused || pinned;

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setPinned(false);
        setHovered(false);
        setFocused(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPinned(false);
        setHovered(false);
        setFocused(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const alignClasses =
    align === "left"
      ? "left-0"
      : align === "right"
        ? "left-0 sm:left-auto sm:right-0"
        : "left-0 sm:left-1/2 sm:-translate-x-1/2";

  const placementClasses =
    placement === "bottom" ? "top-full mt-2" : "bottom-full mb-2";

  return (
    <span
      ref={rootRef}
      className={`relative inline-flex items-center align-middle ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onClick={(e) => {
          e.stopPropagation();
          setPinned((prev) => {
            const next = !prev;
            if (!next) {
              setHovered(false);
              setFocused(false);
            }
            return next;
          });
        }}
        onFocus={(e) => {
          if (e.currentTarget.matches(":focus-visible")) setFocused(true);
        }}
        onBlur={() => setFocused(false)}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[var(--foreground-muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
      >
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {open && (
        <span
          id={id}
          role="tooltip"
          className={`absolute z-50 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-[var(--border-strong)] bg-[var(--foreground)] px-3 py-2.5 text-left text-xs font-normal leading-relaxed text-slate-100 shadow-[var(--shadow-floating)] ${placementClasses} ${alignClasses}`}
        >
          {content}
        </span>
      )}
    </span>
  );
}
