"use client";

import { COLORS } from "./types";
import type { WageThresholds } from "@/lib/soc";

interface WageTierRulerProps {
  thresholds: WageThresholds;
  salary: number;
  label: string;
  projected?: boolean;
}

/**
 * Horizontal proportional ruler showing how the entered base salary sits relative
 * to Level I–IV prevailing wage thresholds in the selected county.
 */
export default function WageTierRuler({
  thresholds,
  salary,
  label,
  projected = false,
}: WageTierRulerProps) {
  const { l1, l2, l3, l4 } = thresholds;
  if (!(l1 > 0 && l2 >= l1 && l3 >= l2 && l4 >= l3)) return null;

  const spread = Math.max(l4 - l1, 1);
  const minVal = Math.max(0, Math.floor(l1 - spread * 0.25));
  const maxVal = Math.ceil(l4 + spread * 0.25);
  const span = Math.max(maxVal - minVal, 1);

  const toPct = (value: number) =>
    Math.min(100, Math.max(0, ((value - minVal) / span) * 100));

  const p1 = toPct(l1);
  const p2 = toPct(l2);
  const p3 = toPct(l3);
  const p4 = toPct(l4);
  const markerPct = salary > 0 ? toPct(salary) : null;
  const isClampedLow = salary > 0 && salary < minVal;
  const isClampedHigh = salary > maxVal;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[var(--foreground-secondary)]">
          {label}
          {projected && (
            <span className="ml-1.5 rounded bg-[var(--brand-primary-muted)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--brand-primary)]">
              Modeled
            </span>
          )}
        </span>
        {salary > 0 && (
          <span className="font-mono text-xs font-semibold text-[var(--foreground)] tabular-nums">
            Your pay: ${salary.toLocaleString()}
          </span>
        )}
      </div>

      {/* Ruler track */}
      <div
        className="relative pt-3 pb-5"
        role="img"
        aria-label={`${label}: Level I $${l1.toLocaleString()}, Level II $${l2.toLocaleString()}, Level III $${l3.toLocaleString()}, Level IV $${l4.toLocaleString()}${
          salary > 0 ? `. Your salary $${salary.toLocaleString()}.` : ""
        }`}
      >
        <div className="relative flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full"
            style={{ width: `${p1}%`, backgroundColor: COLORS.BELOW_L1 }}
          />
          <div
            className="h-full"
            style={{ width: `${p2 - p1}%`, backgroundColor: COLORS.L1 }}
          />
          <div
            className="h-full"
            style={{ width: `${p3 - p2}%`, backgroundColor: COLORS.L2 }}
          />
          <div
            className="h-full"
            style={{ width: `${p4 - p3}%`, backgroundColor: COLORS.L3 }}
          />
          <div
            className="h-full flex-1"
            style={{ backgroundColor: COLORS.L4 }}
          />
        </div>

        {/* Threshold tick marks & labels (collapse flat identical wages into a single badge) */}
        {l1 === l4 ? (
          <div
            className="pointer-events-none absolute top-3 -translate-x-1/2 flex flex-col items-center"
            style={{ left: "50%" }}
          >
            <span className="h-2.5 w-[1.5px] bg-white/90" aria-hidden="true" />
            <span className="mt-1.5 font-mono text-[11px] font-semibold text-[var(--foreground-muted)] whitespace-nowrap tabular-nums">
              L1–L4
              <span className="text-[10px] font-medium ml-1">
                ${Math.round(l1 / 1000)}k
              </span>
            </span>
          </div>
        ) : (
          (
            [
              { key: "L1", pct: p1, val: l1 },
              { key: "L2", pct: p2, val: l2 },
              { key: "L3", pct: p3, val: l3 },
              { key: "L4", pct: p4, val: l4 },
            ] as const
          ).map((tick) => (
            <div
              key={tick.key}
              className="pointer-events-none absolute top-3 -translate-x-1/2 flex flex-col items-center"
              style={{ left: `${tick.pct}%` }}
            >
              <span className="h-2.5 w-[1.5px] bg-white/90" aria-hidden="true" />
              <span className="mt-1.5 font-mono text-[11px] font-semibold text-[var(--foreground-muted)] whitespace-nowrap tabular-nums">
                {tick.key}
                <span className="hidden sm:inline text-[10px] font-medium ml-0.5">
                  ${Math.round(tick.val / 1000)}k
                </span>
              </span>
            </div>
          ))
        )}

        {/* Salary position pin */}
        {markerPct !== null && (
          <div
            className="pointer-events-none absolute top-1 -translate-x-1/2 flex flex-col items-center transition-[left] duration-300 ease-out"
            style={{ left: `${markerPct}%` }}
          >
            <span
              className="flex h-6 w-1.5 items-center justify-center rounded-full bg-[var(--foreground)] ring-2 ring-white shadow-sm"
              title={`Your salary: $${salary.toLocaleString()}${
                isClampedLow ? " (below displayed range)" : isClampedHigh ? " (above displayed range)" : ""
              }`}
            />
          </div>
        )}
      </div>
    </div>
  );
}
