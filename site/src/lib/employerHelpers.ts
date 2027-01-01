export interface EmployerVariant {
  name: string;
  count: number;
}

export interface EmployerRelatedEntity {
  slug: string;
  name: string;
  certifiedCount: number;
}

export interface EmployerYearPoint {
  year: string;
  certified: number;
  certifiedWithdrawn: number;
  withdrawn: number;
  denied: number;
  l1: number;
  l2: number;
  l3: number;
  l4: number;
  medianSalary: number;
}

export interface EmployerFiledLevelExposure {
  filedLevel: "I" | "II" | "III" | "IV";
  modeledCount: number;
  meetsEstSameTierPct: number;
  dropsToLowerTierPct: number;
  belowEstL1Pct: number;
  medianGapToKeepTier: number;
}

export interface EmployerRoleRow {
  soc: string;
  mapSoc: string;
  title: string;
  certified: number;
  sharePct: number;
  medianSalary: number;
  l1: number;
  l2: number;
  l3: number;
  l4: number;
  modeledCount: number;
  belowEst2027L1Pct: number;
}

export interface EmployerCountyRow {
  fips: string;
  county: string;
  state: string;
  certified: number;
  sharePct: number;
  medianSalary: number;
  l1: number;
  l2: number;
  l3: number;
  l4: number;
  modeledCount: number;
  belowEst2027L1Pct: number;
}

export interface EmployerStateRow {
  state: string;
  certified: number;
  sharePct: number;
  medianSalary: number;
}

export interface EmployerProfile {
  slug: string;
  rank: number;
  name: string;
  primaryLookupName: string;
  lookupNames: string[];
  naics: string;
  hqCity: string;
  hqState: string;
  entityConsolidation: {
    method: "fein" | "name_fallback";
    variantCount: number;
    variants: EmployerVariant[];
  };
  relatedEntities: EmployerRelatedEntity[];
  coverage: {
    periodLabel: string;
    quartersIncluded: string[];
    quartersMissing: string[];
    visaClass: string;
    totalRows: number;
    certifiedCount: number;
    workerPositionsCertified: number;
    fullTimeCertified: number;
    partTimeCertified: number;
    singleWorksiteCertified: number;
    multiWorksiteCertified: number;
    validWageCount: number;
    outlierWageCount: number;
    excludedWageCount: number;
    rangeOfferCount: number;
    matchedOflcCount: number;
    unmatchedCountyCount: number;
    unmatchedSocCount: number;
  };
  statusBreakdown: {
    certified: number;
    certifiedWithdrawn: number;
    withdrawn: number;
    denied: number;
    other: number;
  };
  yearlyTrend: EmployerYearPoint[];
  wageLevels: {
    l1: number;
    l2: number;
    l3: number;
    l4: number;
    oewsTotal: number;
    notApplicableOrBlank: number;
  };
  salary: {
    count: number;
    median: number;
    p10: number;
    p25: number;
    p75: number;
    p90: number;
    medianUpperRange: number;
    rangeOfferPct: number;
    filedPwCompared: number;
    medianSpreadVsFiledPwPct: number;
    aboveFiledPwPct: number;
    oflc2026Compared: number;
    medianSpreadVs2026OflcPct: number;
    atOrBelow2026OflcPct: number;
  };
  filingIntent: {
    newEmployment: number;
    continuedEmployment: number;
    changePreviousEmployment: number;
    newConcurrentEmployment: number;
    changeEmployer: number;
    amendedPetition: number;
    totalCertified: number;
  };
  compliance: {
    secondaryEntity: {
      yes: number;
      no: number;
      unknown: number;
      yesPct: number;
      topClients: { name: string; count: number }[];
    };
    h1bDependent: {
      yes: number;
      no: number;
      na: number;
      unknown: number;
      yesPct: number;
      statusLabel: string;
    };
    willfulViolator: {
      yes: number;
      no: number;
      unknown: number;
    };
  };
  wageSource: {
    oews: number;
    survey: number;
    cba: number;
    sca: number;
    dba: number;
    other: number;
    surveyPct: number;
    topSurveys: { name: string; count: number }[];
  };
  exposure2027: {
    modeledCount: number;
    coveragePctOfCertified: number;
    singleWorksiteModeled: number;
    multiWorksiteModeled: number;
    excludedReasons: {
      partTime: number;
      missingOrInvalidWage: number;
      unmatchedCounty: number;
      unmatchedSoc: number;
      missingCurrentOflc: number;
    };
    belowEst2027L1Count: number;
    belowEst2027L1Pct: number;
    belowCurrent2026L1Count: number;
    belowCurrent2026L1Pct: number;
    tierImpact: {
      holds: number;
      drop1: number;
      drop2plus: number;
      dropsBelowL1: number;
      belowCurrentL1: number;
    };
    byFiledLevel: EmployerFiledLevelExposure[];
    recentSubset: {
      periodLabel: string;
      modeledCount: number;
      belowEst2027L1Pct: number;
      medianSalary: number;
    };
  };
  topRoles: EmployerRoleRow[];
  topLocations: EmployerCountyRow[];
  topStates: EmployerStateRow[];
}

export interface EmployerIndexEntry {
  slug: string;
  rank: number;
  name: string;
  hqState: string;
  certified: number;
  medianSalary: number;
  l1Pct: number;
  l2Pct: number;
  l3Pct: number;
  l4Pct: number;
  surveyPct: number;
  secondaryYesPct: number;
  h1bDependent: string;
  belowEst2027L1Pct: number;
  modeledCount: number;
  topSoc: string;
  topSocTitle: string;
  variantCount: number;
}

export interface EmployerManifest {
  dataset: string;
  periodLabel: string;
  quartersIncluded: string[];
  quartersMissing: string[];
  visaClassFilter: string;
  statusFilterForMetrics: string;
  rawFilesProcessed: number;
  totalRawRowsScanned: number;
  totalH1bRows: number;
  totalUniqueH1bEntities: number;
  totalCertifiedH1bAll: number;
  topNExported: number;
  totalCertifiedTopN: number;
  shareOfCertifiedPct: number;
  entityConsolidation: {
    primaryMethod: string;
    fallbackMethod: string;
    topNFeinMergedMultiVariant: number;
    topNNameFallback: number;
  };
  wageNormalization: {
    hourToYear: number;
    weekToYear: number;
    biweekToYear: number;
    monthToYear: number;
    minValidAnnual: number;
    maxValidAnnual: number;
    partTimeExcludedFromAnnualStats: boolean;
  };
  generatedAtUtc: string;
}

export function formatUsd(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "—";
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

export function formatPct(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return "0%";
  const rounded = Number(value.toFixed(decimals));
  return `${rounded}%`;
}

export function sharePct(part: number, total: number): number {
  if (!Number.isFinite(part) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}

export function getDominantWageLevel(wl: EmployerProfile["wageLevels"]): {
  level: 1 | 2 | 3 | 4 | 0;
  label: string;
  shortLabel: string;
  sharePct: number;
} {
  if (wl.oewsTotal <= 0) {
    return { level: 0, label: "Non-OEWS / Survey", shortLabel: "Survey", sharePct: 0 };
  }
  const candidates: Array<{ level: 1 | 2 | 3 | 4; count: number; label: string; shortLabel: string }> = [
    { level: 1, count: wl.l1, label: "Level I", shortLabel: "L1" },
    { level: 2, count: wl.l2, label: "Level II", shortLabel: "L2" },
    { level: 3, count: wl.l3, label: "Level III", shortLabel: "L3" },
    { level: 4, count: wl.l4, label: "Level IV", shortLabel: "L4" },
  ];
  candidates.sort((a, b) => b.count - a.count || b.level - a.level);
  const top = candidates[0];
  return {
    level: top.level,
    label: top.label,
    shortLabel: top.shortLabel,
    sharePct: sharePct(top.count, wl.oewsTotal),
  };
}

export function truncateAtWord(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  const sliced = text.slice(0, maxLen).trimEnd();
  const lastSpace = sliced.lastIndexOf(" ");
  if (lastSpace >= Math.floor(maxLen * 0.5)) {
    return sliced.slice(0, lastSpace).trimEnd().replace(/[,;&-]+$/, "");
  }
  return sliced.replace(/[,;&-]+$/, "");
}

/**
 * Generates SEO title (rendered <= 60c with " | WageMap" suffix = 49c max core)
 * and description (<= 156c) unique to each employer profile.
 */
export function buildEmployerMeta(profile: Pick<EmployerProfile, "name" | "coverage" | "salary" | "wageLevels" | "exposure2027">): {
  title: string;
  description: string;
} {
  const maxCore = 49; // 60 - " | WageMap".length (11)
  const preferred = `${profile.name} H-1B Wages & Levels`;
  const medium = `${profile.name} H-1B Wages`;
  const short = `${profile.name} H-1B`;

  let title: string;
  if (preferred.length <= maxCore) {
    title = preferred;
  } else if (medium.length <= maxCore) {
    title = medium;
  } else if (short.length <= maxCore) {
    title = short;
  } else {
    title = `${truncateAtWord(profile.name, maxCore - 5)} H-1B`;
  }

  const dom = getDominantWageLevel(profile.wageLevels);
  const med = profile.salary.median > 0 ? formatUsd(profile.salary.median) : "N/A";
  const certStr = profile.coverage.certifiedCount.toLocaleString("en-US");
  const levelSnippet = dom.level > 0 ? `${dom.label} (${dom.sharePct}%)` : "mostly survey-based";
  const expSnippet =
    profile.exposure2027.modeledCount > 0
      ? ` Est. Feb 2027 <L1: ${profile.exposure2027.belowEst2027L1Pct}%.`
      : "";

  const fullDesc = `${profile.name} H-1B data (FY24–26 Q3): ${certStr} certified LCAs, ${med} median base pay, top tier ${levelSnippet}.${expSnippet}`;
  const description = fullDesc.length <= 156 ? fullDesc : `${truncateAtWord(fullDesc, 155)}.`;

  return { title, description };
}

export interface EmployerFaqItem {
  q: string;
  a: string;
}

export function buildEmployerFaqItems(profile: EmployerProfile): EmployerFaqItem[] {
  const cert = profile.coverage.certifiedCount.toLocaleString("en-US");
  const med = profile.salary.median > 0 ? formatUsd(profile.salary.median) : "not available";
  const p25 = profile.salary.p25 > 0 ? formatUsd(profile.salary.p25) : "N/A";
  const p75 = profile.salary.p75 > 0 ? formatUsd(profile.salary.p75) : "N/A";
  const dom = getDominantWageLevel(profile.wageLevels);
  const l1Pct = sharePct(profile.wageLevels.l1, profile.wageLevels.oewsTotal);
  const l4Pct = sharePct(profile.wageLevels.l4, profile.wageLevels.oewsTotal);
  const exp = profile.exposure2027;

  const items: EmployerFaqItem[] = [
    {
      q: `How many certified H-1B LCAs did ${profile.name} file in FY 2024–2026 Q3?`,
      a: `${profile.name} had ${cert} certified H-1B Labor Condition Applications covering ${profile.coverage.workerPositionsCertified.toLocaleString("en-US")} worker positions across FY 2024, FY 2025, and FY 2026 Q3 (note: FY 2026 Q1 and Q2 files are not included in this dataset). Certified-withdrawn (${profile.statusBreakdown.certifiedWithdrawn.toLocaleString("en-US")}), withdrawn (${profile.statusBreakdown.withdrawn.toLocaleString("en-US")}), and denied (${profile.statusBreakdown.denied.toLocaleString("en-US")}) filings are tracked separately and excluded from offered-wage metrics.`,
    },
    {
      q: `What is the median H-1B base salary offered by ${profile.name}?`,
      a: `Across ${profile.salary.count.toLocaleString("en-US")} full-time certified H-1B LCAs with valid annualized base wages, ${profile.name}'s median offered base pay (WAGE_RATE_OF_PAY_FROM) is ${med}, with the middle 50% (25th to 75th percentile) ranging from ${p25} to ${p75}. These DOL figures reflect base salary only and exclude equity, RSUs, sign-on bonuses, and performance bonuses.`,
    },
    {
      q: `Which H-1B wage levels does ${profile.name} file most often?`,
      a:
        profile.wageLevels.oewsTotal > 0
          ? `Among ${profile.wageLevels.oewsTotal.toLocaleString("en-US")} OEWS-classified certified filings, ${dom.label} is most common at ${dom.sharePct}%. Level I accounts for ${l1Pct}% and Level IV accounts for ${l4Pct}%.${profile.wageSource.survey > 0 ? ` Additionally, ${profile.wageSource.surveyPct}% of all certified filings used an independent private wage survey rather than OEWS tiers.` : ""}`
          : `${profile.name} primarily uses non-OEWS prevailing wage sources (${profile.wageSource.surveyPct}% independent wage survey; ${profile.wageLevels.notApplicableOrBlank.toLocaleString("en-US")} certified filings without an OEWS Level I–IV tag).`,
    },
  ];

  if (exp.modeledCount > 0) {
    items.push({
      q: `How exposed are ${profile.name}'s historical filings to the Feb 9, 2027 wage rule?`,
      a: `In our modeled sensitivity check of ${exp.modeledCount.toLocaleString("en-US")} full-time certified H-1B LCAs matched to county OFLC tables, ${exp.belowEst2027L1Pct}% of historical base-wage offers fall below the estimated February 9, 2027 Level I (34th percentile) floor for the same SOC and county. This is an analytical estimate based on unadjusted FY 2024–2026 Q3 wages and modeled thresholds (FR Doc. 2026-25225)—not a legal determination or forecast of future petitions, as the rule applies prospectively and DOL has not yet published official 2027 dollar tables.`,
    });
  }

  if (profile.compliance.secondaryEntity.yes > 0 || profile.compliance.h1bDependent.statusLabel !== "Not Reported") {
    items.push({
      q: `Does ${profile.name} place H-1B workers at third-party client sites or report H-1B dependency?`,
      a: `In DOL Form ETA-9035 filings with reported status, ${profile.compliance.secondaryEntity.yesPct}% indicated placement at a secondary entity / third-party worksite (${profile.compliance.secondaryEntity.yes.toLocaleString("en-US")} certified filings). For H-1B dependency, the employer's filing status is categorized as "${profile.compliance.h1bDependent.statusLabel}" (${profile.compliance.h1bDependent.yes.toLocaleString("en-US")} "Yes", ${profile.compliance.h1bDependent.no.toLocaleString("en-US")} "No").`,
    });
  }

  return items;
}

export function buildEmployerNarrative(profile: EmployerProfile): string {
  const cert = profile.coverage.certifiedCount.toLocaleString("en-US");
  const topRole = profile.topRoles[0];
  const topState = profile.topStates[0];
  const dom = getDominantWageLevel(profile.wageLevels);
  const parts: string[] = [
    `${profile.name} ranks #${profile.rank.toLocaleString("en-US")} nationwide with ${cert} certified H-1B LCAs in FY 2024–2026 Q3`,
  ];
  if (topRole) {
    parts[0] += `, led by ${topRole.title} (${topRole.soc}, ${topRole.sharePct}% of filings)`;
  }
  parts[0] += ".";

  if (profile.salary.median > 0) {
    parts.push(
      `Median full-time offered base pay is ${formatUsd(profile.salary.median)} (IQR ${formatUsd(profile.salary.p25)}–${formatUsd(profile.salary.p75)}), and ${dom.level > 0 ? `${dom.label} is the most frequent OEWS tier (${dom.sharePct}%)` : `${profile.wageSource.surveyPct}% of filings rely on private wage surveys`}.`
    );
  }
  if (topState) {
    parts.push(`Top hiring state is ${topState.state} (${topState.sharePct}% of certified filings).`);
  }
  return parts.join(" ");
}

export const INTENT_LABELS: Record<
  "newEmployment" | "continuedEmployment" | "changeEmployer" | "amendedPetition" | "changePreviousEmployment" | "newConcurrentEmployment",
  { label: string; description: string }
> = {
  newEmployment: {
    label: "New Employment",
    description: "Cap-subject, new hires, or initial H-1B petitions",
  },
  continuedEmployment: {
    label: "Continued Employment",
    description: "Extensions with the same employer without material change",
  },
  changeEmployer: {
    label: "Change of Employer",
    description: "H-1B transfers from another sponsoring employer",
  },
  amendedPetition: {
    label: "Amended Petition",
    description: "Material job, role, or worksite location changes",
  },
  changePreviousEmployment: {
    label: "Change in Previous Employment",
    description: "Changes to previously approved employment terms",
  },
  newConcurrentEmployment: {
    label: "New Concurrent Employment",
    description: "Additional simultaneous H-1B employment",
  },
};
