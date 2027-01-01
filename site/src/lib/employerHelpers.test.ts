import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildEmployerFaqItems,
  buildEmployerMeta,
  buildEmployerNarrative,
  formatPct,
  formatUsd,
  getDominantWageLevel,
  sharePct,
  truncateAtWord,
  type EmployerProfile,
} from "./employerHelpers.ts";
import { TITLE_SUFFIX } from "./seoMetadata.ts";

const SAMPLE_PROFILE: EmployerProfile = {
  slug: "example-tech-inc",
  rank: 12,
  name: "Example Tech Inc",
  primaryLookupName: "EXAMPLE TECH INC",
  lookupNames: ["EXAMPLE TECH INC", "EXAMPLE TECH"],
  naics: "541511",
  hqCity: "San Jose",
  hqState: "CA",
  entityConsolidation: {
    method: "fein",
    variantCount: 2,
    variants: [
      { name: "Example Tech Inc", count: 900 },
      { name: "EXAMPLE TECH, INC.", count: 100 },
    ],
  },
  relatedEntities: [],
  coverage: {
    periodLabel: "FY 2024 – FY 2026 Q3",
    quartersIncluded: ["FY2024 Q1", "FY2025 Q1", "FY2026 Q3"],
    quartersMissing: ["FY2026 Q1", "FY2026 Q2"],
    visaClass: "H-1B",
    totalRows: 1120,
    certifiedCount: 1000,
    workerPositionsCertified: 1050,
    fullTimeCertified: 980,
    partTimeCertified: 20,
    singleWorksiteCertified: 850,
    multiWorksiteCertified: 150,
    validWageCount: 970,
    outlierWageCount: 5,
    excludedWageCount: 5,
    rangeOfferCount: 400,
    matchedOflcCount: 950,
    unmatchedCountyCount: 10,
    unmatchedSocCount: 10,
  },
  statusBreakdown: {
    certified: 1000,
    certifiedWithdrawn: 80,
    withdrawn: 30,
    denied: 10,
    other: 0,
  },
  yearlyTrend: [
    { year: "2024", certified: 400, certifiedWithdrawn: 30, withdrawn: 10, denied: 4, l1: 60, l2: 180, l3: 100, l4: 40, medianSalary: 150000 },
    { year: "2025", certified: 450, certifiedWithdrawn: 35, withdrawn: 15, denied: 4, l1: 70, l2: 200, l3: 110, l4: 50, medianSalary: 158000 },
    { year: "2026", certified: 150, certifiedWithdrawn: 15, withdrawn: 5, denied: 2, l1: 20, l2: 70, l3: 40, l4: 15, medianSalary: 165000 },
  ],
  wageLevels: {
    l1: 150,
    l2: 450,
    l3: 250,
    l4: 105,
    oewsTotal: 955,
    notApplicableOrBlank: 45,
  },
  salary: {
    count: 970,
    median: 155000,
    p10: 115000,
    p25: 135000,
    p75: 185000,
    p90: 220000,
    medianUpperRange: 195000,
    rangeOfferPct: 41.2,
    filedPwCompared: 970,
    medianSpreadVsFiledPwPct: 12.4,
    aboveFiledPwPct: 88.5,
    oflc2026Compared: 950,
    medianSpreadVs2026OflcPct: 6.2,
    atOrBelow2026OflcPct: 21.0,
  },
  filingIntent: {
    newEmployment: 320,
    continuedEmployment: 380,
    changePreviousEmployment: 40,
    newConcurrentEmployment: 10,
    changeEmployer: 240,
    amendedPetition: 110,
    totalCertified: 1000,
  },
  compliance: {
    secondaryEntity: { yes: 120, no: 880, unknown: 0, yesPct: 12.0, topClients: [{ name: "Client Co", count: 40 }] },
    h1bDependent: { yes: 0, no: 1000, na: 0, unknown: 0, yesPct: 0, statusLabel: "Not H-1B Dependent" },
    willfulViolator: { yes: 0, no: 1000, unknown: 0 },
  },
  wageSource: {
    oews: 955,
    survey: 45,
    cba: 0,
    sca: 0,
    dba: 0,
    other: 0,
    surveyPct: 4.5,
    topSurveys: [{ name: "Radford Global Technology Survey", count: 45 }],
  },
  exposure2027: {
    modeledCount: 950,
    coveragePctOfCertified: 95.0,
    singleWorksiteModeled: 810,
    multiWorksiteModeled: 140,
    excludedReasons: {
      partTime: 20,
      missingOrInvalidWage: 10,
      unmatchedCounty: 10,
      unmatchedSoc: 10,
      missingCurrentOflc: 0,
    },
    belowEst2027L1Count: 190,
    belowEst2027L1Pct: 20.0,
    belowCurrent2026L1Count: 50,
    belowCurrent2026L1Pct: 5.3,
    tierImpact: { holds: 210, drop1: 480, drop2plus: 70, dropsBelowL1: 140, belowCurrentL1: 50 },
    byFiledLevel: [
      { filedLevel: "I", modeledCount: 150, meetsEstSameTierPct: 32.0, dropsToLowerTierPct: 68.0, belowEstL1Pct: 68.0, medianGapToKeepTier: 18500 },
      { filedLevel: "II", modeledCount: 440, meetsEstSameTierPct: 28.0, dropsToLowerTierPct: 72.0, belowEstL1Pct: 18.0, medianGapToKeepTier: 26000 },
      { filedLevel: "III", modeledCount: 250, meetsEstSameTierPct: 40.0, dropsToLowerTierPct: 60.0, belowEstL1Pct: 2.0, medianGapToKeepTier: 21000 },
      { filedLevel: "IV", modeledCount: 110, meetsEstSameTierPct: 55.0, dropsToLowerTierPct: 45.0, belowEstL1Pct: 0.0, medianGapToKeepTier: 0 },
    ],
    recentSubset: {
      periodLabel: "FY 2025 – FY 2026 Q3",
      modeledCount: 580,
      belowEst2027L1Pct: 16.4,
      medianSalary: 160000,
    },
  },
  topRoles: [
    { soc: "15-1252", mapSoc: "15-1252", title: "Software Developers", certified: 650, sharePct: 65.0, medianSalary: 162000, l1: 90, l2: 300, l3: 180, l4: 80, modeledCount: 630, belowEst2027L1Pct: 15.2 },
  ],
  topLocations: [
    { fips: "06085", county: "Santa Clara County", state: "CA", certified: 500, sharePct: 50.0, medianSalary: 175000, l1: 60, l2: 240, l3: 140, l4: 60, modeledCount: 490, belowEst2027L1Pct: 12.0 },
  ],
  topStates: [
    { state: "CA", certified: 700, sharePct: 70.0, medianSalary: 168000 },
  ],
};

describe("employerHelpers", () => {
  it("formats currency and percentages safely", () => {
    assert.equal(formatUsd(155000), "$155,000");
    assert.equal(formatUsd(0), "—");
    assert.equal(formatPct(12.34), "12.3%");
    assert.equal(sharePct(1, 4), 25);
    assert.equal(sharePct(5, 0), 0);
  });

  it("identifies dominant OEWS tier and non-OEWS fallback", () => {
    assert.equal(getDominantWageLevel(SAMPLE_PROFILE.wageLevels).label, "Level II");
    assert.equal(
      getDominantWageLevel({ l1: 0, l2: 0, l3: 0, l4: 0, oewsTotal: 0, notApplicableOrBlank: 100 }).shortLabel,
      "Survey"
    );
  });

  it("builds SEO metadata within character limits even for very long legal names", () => {
    const meta = buildEmployerMeta(SAMPLE_PROFILE);
    assert.ok(`${meta.title}${TITLE_SUFFIX}`.length <= 60, `Title too long: ${meta.title}${TITLE_SUFFIX}`);
    assert.ok(meta.description.length <= 156, `Description too long (${meta.description.length}): ${meta.description}`);

    const longNameProfile = {
      ...SAMPLE_PROFILE,
      name: "The Board of Trustees of the Leland Stanford Junior University Medical Center Holdings LLC",
    };
    const longMeta = buildEmployerMeta(longNameProfile);
    assert.ok(`${longMeta.title}${TITLE_SUFFIX}`.length <= 60, `Long title exceeded 60c: ${longMeta.title}${TITLE_SUFFIX}`);
    assert.ok(longMeta.description.length <= 156, `Long desc exceeded 156c: ${longMeta.description}`);
  });

  it("generates unique, transparent FAQ items and narrative summary", () => {
    const faqs = buildEmployerFaqItems(SAMPLE_PROFILE);
    assert.equal(faqs.length, 5);
    assert.ok(faqs[0].a.includes("1,000"));
    assert.ok(faqs[0].a.includes("FY 2026 Q1 and Q2"));
    assert.ok(faqs[3].a.includes("not a legal determination"));
    assert.ok(buildEmployerNarrative(SAMPLE_PROFILE).includes("ranks #12 nationwide"));
    assert.equal(truncateAtWord("Alpha Beta Gamma Delta", 15), "Alpha Beta");
  });
});
