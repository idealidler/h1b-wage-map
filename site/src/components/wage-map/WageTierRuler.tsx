"use client";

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
  const l1Width = p2 - p1;
  const l2Width = p3 - p2;
  const l3Width = p4 - p3;
  const l4Width = 100 - p4;
  const markerPct = salary > 0 ? toPct(salary) : null;
  const isClampedLow = salary > 0 && salary < minVal;
  const isClampedHigh = salary > maxVal;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[var(--color-text-secondary)]">
          {label}
          {projected && (
            <span className="badge badge-primary ml-1.5">
              Modeled
            </span>
          )}
        </span>
        {salary > 0 && (
          <span className="text-xs font-semibold text-[var(--color-text-primary)] tabular-nums">
            Your pay: ${salary.toLocaleString()}
          </span>
        )}
      </div>

      {/* Ruler track */}
      <div
        className="relative pt-2.5 pb-6"
        role="img"
        aria-label={`${label}: Level I $${l1.toLocaleString()}, Level II $${l2.toLocaleString()}, Level III $${l3.toLocaleString()}, Level IV $${l4.toLocaleString()}${
          salary > 0 ? `. Your salary $${salary.toLocaleString()}.` : ""
        }`}
      >
        <div className="relative flex h-5 w-full overflow-hidden rounded-full bg-[var(--color-bg-subtle)]">
          <div
            className="flex h-full items-center justify-center text-xs font-semibold text-[var(--color-wage-below-text)]"
            style={{ width: `${p1}%`, backgroundColor: "var(--color-wage-below-fill)" }}
          >
            {p1 >= 10 && <span className="hidden sm:inline leading-none">&lt;L1</span>}
          </div>
          <div
            className="flex h-full items-center justify-center text-xs font-semibold text-white"
            style={{ width: `${l1Width}%`, backgroundColor: "var(--color-wage-l1-badge-bg)" }}
          >
            {l1Width >= 9 && <span className="hidden sm:inline leading-none">L1</span>}
          </div>
          <div
            className="flex h-full items-center justify-center text-xs font-semibold text-[var(--color-wage-l2-badge-text)]"
            style={{ width: `${l2Width}%`, backgroundColor: "var(--color-wage-l2-badge-bg)" }}
          >
            {l2Width >= 9 && <span className="hidden sm:inline leading-none">L2</span>}
          </div>
          <div
            className="flex h-full items-center justify-center text-xs font-semibold text-white"
            style={{ width: `${l3Width}%`, backgroundColor: "var(--color-wage-l3-badge-bg)" }}
          >
            {l3Width >= 9 && <span className="hidden sm:inline leading-none">L3</span>}
          </div>
          <div
            className="flex h-full flex-1 items-center justify-center text-xs font-semibold text-white"
            style={{ backgroundColor: "var(--color-wage-l4-badge-bg)" }}
          >
            {l4Width >= 9 && <span className="hidden sm:inline leading-none">L4</span>}
          </div>
        </div>

        {/* Threshold tick marks & labels (collapse flat identical wages into a single badge) */}
        {l1 === l4 ? (
          <div
            className="pointer-events-none absolute top-2.5 -translate-x-1/2 flex flex-col items-center"
            style={{ left: "50%" }}
          >
            <span className="h-5 w-[1.5px] bg-[var(--color-bg-surface)]/90" aria-hidden="true" />
            <span className="mt-1 text-xs font-semibold text-[var(--color-text-muted-strong)] whitespace-nowrap tabular-nums">
              L1–L4
              <span className="font-medium ml-1">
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
              className="pointer-events-none absolute top-2.5 -translate-x-1/2 flex flex-col items-center"
              style={{ left: `${tick.pct}%` }}
            >
              <span className="h-5 w-[1.5px] bg-[var(--color-bg-surface)]/90" aria-hidden="true" />
              <span className="mt-1 text-xs font-semibold text-[var(--color-text-muted-strong)] whitespace-nowrap tabular-nums">
                {tick.key}
                <span className="hidden sm:inline font-medium ml-0.5">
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
              className="flex h-8 w-1.5 items-center justify-center rounded-full bg-[var(--color-text-primary)] ring-2 ring-[var(--color-bg-surface)] shadow-[var(--shadow-sm)]"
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
