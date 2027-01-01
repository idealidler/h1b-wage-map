import {
  DESIGN_COLORS,
  WAGE_LEVEL_TOKENS,
  type WageLevelNumber,
} from "@/lib/designTokens";
import {
  INTENT_LABELS,
  formatUsd,
  sharePct,
  type EmployerProfile,
} from "@/lib/employerHelpers";

export function WageLevelMixChart({
  wageLevels,
}: {
  wageLevels: EmployerProfile["wageLevels"];
}) {
  const rows: Array<{
    level: WageLevelNumber;
    count: number;
    label: string;
    shortLabel: string;
    badgeClass: string;
    description: string;
  }> = [
    {
      level: 1,
      count: wageLevels.l1,
      label: "Level I",
      shortLabel: "L1",
      badgeClass: "badge-l1",
      description: "Entry",
    },
    {
      level: 2,
      count: wageLevels.l2,
      label: "Level II",
      shortLabel: "L2",
      badgeClass: "badge-l2",
      description: "Developing",
    },
    {
      level: 3,
      count: wageLevels.l3,
      label: "Level III",
      shortLabel: "L3",
      badgeClass: "badge-l3",
      description: "Qualified",
    },
    {
      level: 4,
      count: wageLevels.l4,
      label: "Level IV",
      shortLabel: "L4",
      badgeClass: "badge-l4",
      description: "Experienced",
    },
  ];

  const oewsTotal = wageLevels.oewsTotal;

  if (oewsTotal <= 0) {
    return (
      <div className="alert alert-info">
        <p>
          No OEWS Level I–IV classifications appear on this employer&rsquo;s certified H-1B filings.
          All {wageLevels.notApplicableOrBlank.toLocaleString("en-US")} certified filings used a non-OEWS source (such as a private wage survey, CBA, or SCA) or left the level blank.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Stacked Distribution Bar */}
      <div
        className="flex h-7 w-full overflow-hidden rounded-[var(--radius-md)] border border-border bg-bg-subtle"
        role="img"
        aria-label={`OEWS Wage Level distribution: ${rows
          .map((r) => `${r.label} ${sharePct(r.count, oewsTotal)}%`)
          .join(", ")}`}
      >
        {rows.map((r) => {
          const pct = sharePct(r.count, oewsTotal);
          if (pct <= 0) return null;
          const token = WAGE_LEVEL_TOKENS[r.level];
          return (
            <div
              key={r.level}
              title={`${r.label}: ${r.count.toLocaleString("en-US")} (${pct}%)`}
              className="flex h-full items-center justify-center overflow-hidden text-xs font-bold tabular-nums transition-all"
              style={{
                width: `${pct}%`,
                backgroundColor: token.fill,
                color: r.level === 3 ? DESIGN_COLORS.bgSurface : DESIGN_COLORS.textPrimary,
              }}
            >
              {pct >= 11 ? `${r.shortLabel} ${Math.round(pct)}%` : ""}
            </div>
          );
        })}
      </div>

      {/* Detailed Rows (always pairs color with explicit text labels) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {rows.map((r) => {
          const pct = sharePct(r.count, oewsTotal);
          const token = WAGE_LEVEL_TOKENS[r.level];
          return (
            <div
              key={r.level}
              className="rounded-[var(--radius-md)] border border-border bg-bg-main p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`badge ${r.badgeClass}`}>{r.label}</span>
                  <span className="text-xs font-medium text-text-secondary">{r.description}</span>
                </div>
                <span className="type-numeric text-sm font-bold text-text-primary">
                  {pct}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-[var(--radius-full)] bg-bg-subtle">
                <div
                  className="h-full rounded-[var(--radius-full)]"
                  style={{ width: `${Math.min(100, pct)}%`, backgroundColor: token.fill }}
                />
              </div>
              <p className="type-caption type-numeric text-text-muted">
                {r.count.toLocaleString("en-US")} certified LCAs
              </p>
            </div>
          );
        })}
      </div>

      {wageLevels.notApplicableOrBlank > 0 && (
        <p className="type-caption font-normal text-text-muted">
          Note: Share percentages above cover the{" "}
          <strong className="text-text-primary tabular-nums">
            {oewsTotal.toLocaleString("en-US")}
          </strong>{" "}
          OEWS-classified certified filings. An additional{" "}
          <strong className="text-text-primary tabular-nums">
            {wageLevels.notApplicableOrBlank.toLocaleString("en-US")}
          </strong>{" "}
          certified filings had no OEWS level tag (typically private wage surveys, CBA, or SCA filings).
        </p>
      )}
    </div>
  );
}

export function SalaryRangeBar({ salary }: { salary: EmployerProfile["salary"] }) {
  if (salary.count <= 0 || salary.median <= 0) {
    return (
      <div className="alert alert-info">
        <p>Insufficient full-time annualized base salary data to compute percentile ranges.</p>
      </div>
    );
  }

  const minBound = Math.max(0, Math.floor(salary.p10 * 0.9));
  const maxBound = Math.max(minBound + 1, Math.ceil(salary.p90 * 1.05));
  const span = maxBound - minBound;
  const toPct = (v: number) => Math.max(0, Math.min(100, ((v - minBound) / span) * 100));

  const p10Pos = toPct(salary.p10);
  const p25Pos = toPct(salary.p25);
  const medPos = toPct(salary.median);
  const p75Pos = toPct(salary.p75);
  const p90Pos = toPct(salary.p90);

  return (
    <div className="space-y-4">
      <div className="relative pt-8 pb-6">
        {/* Median Marker Label */}
        <div
          className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-xs font-bold text-brand-primary tabular-nums"
          style={{ left: `${medPos}%` }}
        >
          Median {formatUsd(salary.median)}
        </div>

        {/* Full Track */}
        <div className="relative h-3 w-full rounded-[var(--radius-full)] bg-bg-subtle border border-border">
          {/* P10–P90 Whisker */}
          <div
            className="absolute top-1/2 h-1 -translate-y-1/2 rounded-[var(--radius-full)] bg-border-strong"
            style={{ left: `${p10Pos}%`, width: `${Math.max(0, p90Pos - p10Pos)}%` }}
          />
          {/* P25–P75 Interquartile Range */}
          <div
            className="absolute top-0 bottom-0 rounded-[var(--radius-full)] bg-brand-primary-border border border-brand-primary"
            style={{ left: `${p25Pos}%`, width: `${Math.max(2, p75Pos - p25Pos)}%` }}
          />
          {/* Median Dot */}
          <div
            className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-full)] border-2 border-bg-surface bg-brand-primary shadow-[var(--shadow-xs)]"
            style={{ left: `${medPos}%` }}
            aria-hidden="true"
          />
        </div>

        {/* P10 and P90 end labels */}
        <div className="mt-2 flex items-center justify-between text-xs font-medium text-text-muted tabular-nums">
          <span>P10: {formatUsd(salary.p10)}</span>
          <span>P90: {formatUsd(salary.p90)}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { label: "10th Percentile", val: salary.p10 },
          { label: "25th Percentile", val: salary.p25 },
          { label: "Median (P50)", val: salary.median, emphasis: true },
          { label: "75th Percentile", val: salary.p75 },
        ].map((item) => (
          <div
            key={item.label}
            className={item.emphasis ? "card-info p-3" : "rounded-[var(--radius-md)] border border-border bg-bg-main p-3"}
          >
            <p className="type-caption font-medium text-text-secondary">{item.label}</p>
            <p className={`mt-1 text-base font-bold type-numeric ${item.emphasis ? "text-brand-primary" : "text-text-primary"}`}>
              {formatUsd(item.val)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FilingIntentChart({
  intent,
}: {
  intent: EmployerProfile["filingIntent"];
}) {
  const keys = [
    "newEmployment",
    "continuedEmployment",
    "changeEmployer",
    "amendedPetition",
    "changePreviousEmployment",
    "newConcurrentEmployment",
  ] as const;

  const total = Math.max(1, intent.totalCertified);
  const rows = keys
    .map((key) => ({
      key,
      ...INTENT_LABELS[key],
      count: intent[key],
      pct: sharePct(intent[key], total),
    }))
    .sort((a, b) => b.count - a.count);

  const maxCount = Math.max(1, ...rows.map((r) => r.count));

  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <div key={row.key} className="space-y-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="min-w-0">
              <span className="text-sm font-semibold text-text-primary">{row.label}</span>
              <span className="ml-2 text-xs font-normal text-text-muted hidden sm:inline">
                {row.description}
              </span>
            </div>
            <span className="type-numeric text-xs font-semibold text-text-primary whitespace-nowrap">
              {row.count.toLocaleString("en-US")}{" "}
              <span className="text-text-muted font-medium">({row.pct}%)</span>
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-[var(--radius-full)] bg-bg-subtle">
            <div
              className="h-full rounded-[var(--radius-full)] bg-brand-primary"
              style={{ width: `${row.count > 0 ? Math.max(2, (row.count / maxCount) * 100) : 0}%` }}
            />
          </div>
        </div>
      ))}
      <p className="type-caption font-normal text-text-muted pt-1">
        Note: On DOL Form ETA-9035, a single certified LCA covering multiple worker positions may flag more than one intent category, so shares can sum above 100%.
      </p>
    </div>
  );
}

export function YearlyVolumeChart({
  yearlyTrend,
}: {
  yearlyTrend: EmployerProfile["yearlyTrend"];
}) {
  if (yearlyTrend.length === 0) return null;
  const maxTotal = Math.max(1, ...yearlyTrend.map((y) => y.certified + y.certifiedWithdrawn + y.withdrawn + y.denied));

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {yearlyTrend.map((point) => {
          const total = point.certified + point.certifiedWithdrawn + point.withdrawn + point.denied;
          const certPct = (point.certified / maxTotal) * 100;
          const otherPct = ((total - point.certified) / maxTotal) * 100;
          const isPartialYear = point.year === "2026";
          return (
            <div key={point.year} className="rounded-[var(--radius-md)] border border-border bg-bg-main p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-text-primary tabular-nums">
                  FY {point.year}
                  {isPartialYear ? " (Q3 only)" : ""}
                </span>
                <span className="badge badge-neutral tabular-nums">
                  {point.medianSalary > 0 ? formatUsd(point.medianSalary) : "—"}
                </span>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded-[var(--radius-full)] bg-bg-subtle">
                <div
                  className="h-full bg-brand-primary"
                  style={{ width: `${certPct}%` }}
                  title={`Certified: ${point.certified.toLocaleString("en-US")}`}
                />
                <div
                  className="h-full bg-border-strong"
                  style={{ width: `${otherPct}%` }}
                  title={`Other statuses: ${(total - point.certified).toLocaleString("en-US")}`}
                />
              </div>
              <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs type-numeric text-text-secondary">
                <span>
                  <strong className="text-text-primary">{point.certified.toLocaleString("en-US")}</strong> certified
                </span>
                <span>
                  {(point.certifiedWithdrawn + point.withdrawn + point.denied).toLocaleString("en-US")} other
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <p className="type-caption font-normal text-text-muted">
        FY 2026 reflects Q3 disclosure data only (FY 2026 Q1 and Q2 files are not included in this build). Blue = Certified; gray = Certified-Withdrawn, Withdrawn, and Denied.
      </p>
    </div>
  );
}

export function ExposureTierImpactBar({
  exposure,
}: {
  exposure: EmployerProfile["exposure2027"];
}) {
  const total = exposure.modeledCount;
  if (total <= 0) {
    return (
      <div className="alert alert-info">
        <p>Insufficient matched full-time LCA filings to model February 2027 wage-rule sensitivity.</p>
      </div>
    );
  }

  const ti = exposure.tierImpact;
  const segments = [
    {
      key: "holds",
      label: "Holds Current Tier",
      count: ti.holds,
      color: WAGE_LEVEL_TOKENS[4].fill,
      badgeClass: "badge-l4",
    },
    {
      key: "drop1",
      label: "Drops 1 Tier",
      count: ti.drop1,
      color: WAGE_LEVEL_TOKENS[2].fill,
      badgeClass: "badge-l2",
    },
    {
      key: "drop2plus",
      label: "Drops 2+ Tiers",
      count: ti.drop2plus,
      color: DESIGN_COLORS.dropMajor,
      badgeClass: "badge-warning",
    },
    {
      key: "dropsBelowL1",
      label: "Drops Below Est. L1",
      count: ti.dropsBelowL1,
      color: WAGE_LEVEL_TOKENS[1].fill,
      badgeClass: "badge-l1",
    },
    {
      key: "belowCurrentL1",
      label: "Below 2026–27 L1",
      count: ti.belowCurrentL1,
      color: DESIGN_COLORS.borderStrong,
      badgeClass: "badge-neutral",
    },
  ];

  return (
    <div className="space-y-4">
      <div
        className="flex h-7 w-full overflow-hidden rounded-[var(--radius-md)] border border-border bg-bg-subtle"
        role="img"
        aria-label={`Modeled tier shift across ${total.toLocaleString("en-US")} historical LCAs: ${segments
          .map((s) => `${s.label} ${sharePct(s.count, total)}%`)
          .join(", ")}`}
      >
        {segments.map((seg) => {
          const pct = sharePct(seg.count, total);
          if (pct <= 0) return null;
          return (
            <div
              key={seg.key}
              title={`${seg.label}: ${seg.count.toLocaleString("en-US")} (${pct}%)`}
              style={{ width: `${pct}%`, backgroundColor: seg.color }}
              className="h-full"
            />
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {segments.map((seg) => (
          <div
            key={seg.key}
            className="rounded-[var(--radius-md)] border border-border bg-bg-main p-3 space-y-1.5"
          >
            <div className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-[var(--radius-xs)]"
                style={{ backgroundColor: seg.color }}
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-text-primary leading-tight">{seg.label}</span>
            </div>
            <p className="text-lg font-bold text-text-primary type-numeric">
              {sharePct(seg.count, total)}%
            </p>
            <p className="type-caption type-numeric text-text-muted">
              {seg.count.toLocaleString("en-US")} LCAs
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
