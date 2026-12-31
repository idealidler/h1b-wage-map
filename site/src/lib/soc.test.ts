import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildCountyCompareCsv,
  compareWageLevels,
  findCountyWagesByFips,
  foldToAsciiUpper,
  formatSocCode,
  formatThresholdIncreasePct,
  getBaseSocCode,
  getEmployerShardKey,
  getEmployerYearlyTrend,
  getLowestQualifyingTier,
  getNextWageTierDelta,
  getWageLevel,
  hasValidWageThresholds,
  hydrateWageMap,
  isValidSocFormat,
  parseSalaryParam,
  repairCorruptedSocCode,
  resolveMapSocCode,
  scopeEmployerSocOption,
  summarizeWageDistribution,
  summarizeWageImpact,
} from "./soc.ts";

describe("SOC and wage helpers", () => {
  it("normalizes SOC codes with .00 when omitted", () => {
    assert.equal(formatSocCode("15-1252"), "15-1252.00");
    assert.equal(formatSocCode("15-1252.00"), "15-1252.00");
    assert.equal(formatSocCode(" 15-1299.08 "), "15-1299.08");
    assert.equal(formatSocCode(""), "");
  });

  it("repairs Excel date-corrupted SOC codes and resolves legacy 2010 / R&D codes", () => {
    assert.equal(repairCorruptedSocCode("3021-11-01 00:00:00"), "11-3021");
    assert.equal(repairCorruptedSocCode("2021-11-01 00:00:00"), "11-2021");
    assert.equal(repairCorruptedSocCode("15-1252.00"), "15-1252.00");

    assert.deepEqual(resolveMapSocCode("3021-11-01 00:00:00"), {
      displayCode: "11-3021.00",
      mapCode: "11-3021.00",
      mappedFromLegacy: false,
    });
    assert.deepEqual(resolveMapSocCode("15-1132"), {
      displayCode: "15-1132.00",
      mapCode: "15-1252.00",
      mappedFromLegacy: true,
    });
    assert.deepEqual(resolveMapSocCode("15-1199.08"), {
      displayCode: "15-1199.08",
      mapCode: "15-2051.01",
      mappedFromLegacy: true,
    });
    assert.deepEqual(resolveMapSocCode("15-1295"), {
      displayCode: "15-1295.00",
      mapCode: "15-1252.00",
      mappedFromLegacy: true,
    });
    assert.deepEqual(resolveMapSocCode("15-1252"), {
      displayCode: "15-1252.00",
      mapCode: "15-1252.00",
      mappedFromLegacy: false,
    });

    assert.equal(isValidSocFormat("15-1252.00"), true);
    assert.equal(isValidSocFormat("15-1252"), true);
    assert.equal(isValidSocFormat("INVALID"), false);
    assert.equal(isValidSocFormat("3021-11-01 00:00:00"), false);

    assert.equal(foldToAsciiUpper("ABIOMED\u00a0INC"), "ABIOMED INC");
    assert.equal(foldToAsciiUpper("  DATA\u00a0\u00a0SCIENTIST "), "DATA SCIENTIST");
  });

  it("extracts base SOC codes", () => {
    assert.equal(getBaseSocCode("15-1252.00"), "15-1252");
    assert.equal(getBaseSocCode("15-1252"), "15-1252");
  });

  it("maps employer prefixes to static shard keys", () => {
    assert.equal(getEmployerShardKey("Google"), "GO");
    assert.equal(getEmployerShardKey("  deloitte"), "DE");
    assert.equal(getEmployerShardKey("A"), "A_");
    assert.equal(getEmployerShardKey("3M"), "00");
    assert.equal(getEmployerShardKey("Körber Pharma"), "KO");
    assert.equal(getEmployerShardKey("Värde"), "VA");
    assert.equal(getEmployerShardKey("Röchling"), "RO");
    assert.equal(getEmployerShardKey("Büro"), "BU");
    assert.equal(getEmployerShardKey("BÃ¼ro"), "BU"); // repaired mojibake Ã¼ -> ü -> U
    assert.equal(getEmployerShardKey("Wärtsilä"), "WA");
    assert.equal(getEmployerShardKey("Hästens"), "HA");
    assert.equal(getEmployerShardKey("O’REILLY AUTO ENTERPRISES LLC"), "OR");
    assert.equal(getEmployerShardKey("D’ADDARIO & COMPANY INC"), "DA");
    assert.equal(getEmployerShardKey("¿PGIM INC"), "PG");
    assert.equal(getEmployerShardKey("¿Z WANG & ASSOCIATES PC"), "Z_");
  });

  it("parses and clamps salary URL parameters safely", () => {
    assert.equal(parseSalaryParam("150000"), 150000);
    assert.equal(parseSalaryParam("150,000"), 150000);
    assert.equal(parseSalaryParam("0"), 0);
    assert.equal(parseSalaryParam("-5000"), null);
    assert.equal(parseSalaryParam("abc"), null);
    assert.equal(parseSalaryParam(""), null);
    assert.equal(parseSalaryParam(null), null);
  });

  it("hydrates compact tuple-v1 wage maps with shared county metadata", () => {
    const counties: Record<string, [string, string]> = {
      "06085": ["Santa Clara County", "CA"],
    };
    const hydrated = hydrateWageMap({ "06085": [152796, 187075, 221374, 255652] }, counties);
    assert.deepEqual(hydrated["06085"], {
      c: "Santa Clara County",
      s: "CA",
      l1: 152796,
      l2: 187075,
      l3: 221374,
      l4: 255652,
    });
  });

  it("computes the lowest qualifying tier across pinned locations (DHS multi-location rule)", () => {
    const locations = [
      { l1: 90000, l2: 110000, l3: 130000, l4: 150000 }, // 135k -> L3
      { l1: 120000, l2: 140000, l3: 165000, l4: 190000 }, // 135k -> L1 (limiting)
      { l1: 100000, l2: 120000, l3: 140000, l4: 160000 }, // 135k -> L2
      { l1: 0, l2: 0, l3: 0, l4: 0 }, // unavailable -> ignored
    ];
    assert.deepEqual(getLowestQualifyingTier(locations, 135000), {
      level: 1,
      limitingIndices: [1],
      validCount: 3,
    });
    assert.equal(getLowestQualifyingTier([{ l1: 0, l2: 0, l3: 0, l4: 0 }], 135000), null);
  });

  it("escapes and formats multi-county comparison CSV output", () => {
    const csv = buildCountyCompareCsv([
      {
        socCode: "15-1252.00",
        jobTitle: "Software Developers, Systems",
        salary: 150000,
        fips: "06085",
        county: "Santa Clara County",
        state: "CA",
        current: { l1: 152796, l2: 187075, l3: 221374, l4: 255652 },
        projected: { l1: 186289, l2: 225355, l3: 264421, l4: 303487 },
        currentLevel: 0,
        projectedLevel: 0,
      },
    ]);
    const lines = csv.split("\n");
    assert.equal(lines.length, 2);
    assert.ok(lines[0].startsWith("SOC Code,Job Title,Annual Base Salary (USD),FIPS,County,State"));
    assert.ok(lines[1].includes('"Software Developers, Systems"'));
    assert.ok(lines[1].includes("Below L1"));
    assert.ok(lines[1].includes("152796,187075,221374,255652"));
    assert.ok(lines[1].includes("186289,225355,264421,303487"));
  });

  it("neutralizes CSV formula-injection prefixes without altering numeric cells", () => {
    const csv = buildCountyCompareCsv([
      {
        socCode: "15-1252.00",
        jobTitle: "=CMD|' /C calc'!A0",
        salary: 120000,
        fips: "+06085",
        county: "-Santa Clara",
        state: "@CA",
        current: { l1: 100000, l2: 120000, l3: 140000, l4: 160000 },
        projected: null,
        currentLevel: 2,
        projectedLevel: 0,
      },
      {
        socCode: "\t=1+1",
        jobTitle: "\r+SUM(A1)",
        salary: 150000,
        fips: "  =2+2",
        county: "King County",
        state: "WA",
        current: null,
        projected: null,
        currentLevel: 0,
        projectedLevel: 0,
      },
    ]);
    const lines = csv.split("\n");
    assert.ok(lines[1].includes("'=CMD|' /C calc'!A0"));
    assert.ok(lines[1].includes(",120000,"));
    assert.ok(lines[1].includes("'+06085"));
    assert.ok(lines[1].includes("'-Santa Clara"));
    assert.ok(lines[1].includes("'@CA"));
    assert.ok(lines[1].includes(",100000,120000,140000,160000,"));
    const secondRow = lines.slice(2).join("\n");
    assert.ok(secondRow.includes("'\t=1+1"));
    assert.ok(secondRow.includes("\"'\r+SUM(A1)\""));
    assert.ok(secondRow.includes("'  =2+2"));
  });

  it("computes highest matching OEWS wage level", () => {
    const thresholds = { l1: 80000, l2: 100000, l3: 120000, l4: 145000 };
    assert.equal(getWageLevel(0, thresholds), 0);
    assert.equal(getWageLevel(-5000, thresholds), 0);
    assert.equal(getWageLevel(79999, thresholds), 0);
    assert.equal(getWageLevel(80000, thresholds), 1);
    assert.equal(getWageLevel(99999, thresholds), 1);
    assert.equal(getWageLevel(100000, thresholds), 2);
    assert.equal(getWageLevel(120000, thresholds), 3);
    assert.equal(getWageLevel(145000, thresholds), 4);
    assert.equal(getWageLevel(200000, thresholds), 4);
  });

  it("computes the salary delta to reach the next wage tier", () => {
    const thresholds = { l1: 80000, l2: 100000, l3: 120000, l4: 145000 };
    assert.deepEqual(getNextWageTierDelta(75000, thresholds), { nextLevel: 1, gap: 5000 });
    assert.deepEqual(getNextWageTierDelta(99000, thresholds), { nextLevel: 2, gap: 1000 });
    assert.deepEqual(getNextWageTierDelta(105000, thresholds), { nextLevel: 3, gap: 15000 });
    assert.equal(getNextWageTierDelta(145000, thresholds), null);
  });

  it("ignores unavailable zeroed thresholds and looks up FIPS across padded keys", () => {
    const unavailable = { l1: 0, l2: 0, l3: 0, l4: 0 };
    assert.equal(hasValidWageThresholds(unavailable), false);
    assert.equal(getWageLevel(120000, unavailable), 0);
    assert.equal(getNextWageTierDelta(120000, unavailable), null);

    const sampleMap = {
      "06085": { l1: 152796, l2: 187075, l3: 221374, l4: 255652 },
    };
    assert.equal(findCountyWagesByFips(sampleMap, 6085)?.l1, 152796);
    assert.equal(findCountyWagesByFips(sampleMap, "06085")?.l4, 255652);
  });

  it("summarizes county wage level distribution for a salary", () => {
    const counties = [
      { l1: 70000, l2: 90000, l3: 110000, l4: 130000 },
      { l1: 90000, l2: 115000, l3: 140000, l4: 165000 },
      { l1: 130000, l2: 155000, l3: 180000, l4: 210000 },
      { l1: 0, l2: 0, l3: 0, l4: 0 },
    ];
    assert.deepEqual(summarizeWageDistribution(120000, counties), {
      totalCounties: 3,
      level4: 0,
      level3: 1,
      level2: 1,
      level1: 0,
      belowLevel1: 1,
    });
  });

  it("strictly scopes employer SOC filings and years to checked years", () => {
    const option = {
      s: "15-1252",
      t: "Software Developers",
      n: 5,
      y: [2023, 2024, 2026],
      yc: { "2023": 2, "2024": 1, "2026": 2 },
    };

    const allYears = scopeEmployerSocOption(option, []);
    assert.equal(allYears?.scopedFilings, 5);
    assert.deepEqual(allYears?.scopedYears, [2026, 2024, 2023]);

    const only2026 = scopeEmployerSocOption(option, [2026]);
    assert.equal(only2026?.scopedFilings, 2);
    assert.deepEqual(only2026?.scopedYears, [2026]);

    const twoYears = scopeEmployerSocOption(option, [2026, 2023]);
    assert.equal(twoYears?.scopedFilings, 4);
    assert.deepEqual(twoYears?.scopedYears, [2026, 2023]);

    assert.equal(scopeEmployerSocOption(option, [2025]), null);
  });

  it("aggregates historical yearly filing trend across company and by job title", () => {
    const companyData = {
      "SOFTWARE ENGINEER": [
        {
          s: "15-1252",
          t: "Software Developers",
          n: 30,
          y: [2024, 2025, 2026],
          yc: { "2024": 10, "2025": 12, "2026": 8 },
        },
      ],
      "DATA SCIENTIST": [
        {
          s: "15-2051",
          t: "Data Scientists",
          n: 9,
          y: [2024, 2026],
          yc: { "2024": 4, "2026": 5 },
        },
      ],
    };

    assert.deepEqual(getEmployerYearlyTrend(companyData, [2026, 2024, 2025], "all"), [
      { year: 2026, filings: 13 },
      { year: 2025, filings: 12 },
      { year: 2024, filings: 14 },
    ]);

    assert.deepEqual(getEmployerYearlyTrend(companyData, [2026, 2024, 2025], "DATA SCIENTIST"), [
      { year: 2026, filings: 5 },
      { year: 2025, filings: 0 },
      { year: 2024, filings: 4 },
    ]);
  });

  it("compares current and projected Feb 2027 wage levels and impact buckets", () => {
    const current = { l1: 100000, l2: 125000, l3: 150000, l4: 175000 };
    const projected = { l1: 124000, l2: 153000, l3: 182000, l4: 211000 };

    // Holds Level IV
    assert.deepEqual(compareWageLevels(220000, current, projected), {
      currentLevel: 4,
      projectedLevel: 4,
      levelDelta: 0,
      entriesDelta: 0,
      oddsPctDelta: 0,
      impactBucket: "holds",
    });

    // Drops 1 tier (L3 46% -> L2 30%)
    assert.deepEqual(compareWageLevels(160000, current, projected), {
      currentLevel: 3,
      projectedLevel: 2,
      levelDelta: -1,
      entriesDelta: -1,
      oddsPctDelta: -16,
      impactBucket: "drop1",
    });

    // Drops 2 tiers (L4 61% -> L2 30%)
    assert.deepEqual(compareWageLevels(176000, current, projected), {
      currentLevel: 4,
      projectedLevel: 2,
      levelDelta: -2,
      entriesDelta: -2,
      oddsPctDelta: -31,
      impactBucket: "drop2plus",
    });

    // Drops below new Level I floor
    assert.deepEqual(compareWageLevels(110000, current, projected), {
      currentLevel: 1,
      projectedLevel: 0,
      levelDelta: -1,
      entriesDelta: -1,
      oddsPctDelta: -15,
      impactBucket: "dropsBelowL1",
    });

    // Already below current Level I
    assert.deepEqual(compareWageLevels(90000, current, projected), {
      currentLevel: 0,
      projectedLevel: 0,
      levelDelta: 0,
      entriesDelta: 0,
      oddsPctDelta: 0,
      impactBucket: "belowCurrentL1",
    });

    // Invalid salary / missing data
    assert.equal(compareWageLevels(0, current, projected).impactBucket, "unavailable");
    assert.equal(compareWageLevels(150000, current, { l1: 0, l2: 0, l3: 0, l4: 0 }).impactBucket, "unavailable");
  });

  it("summarizes national Feb 2027 county impact buckets and percentage changes", () => {
    const currentMap = {
      "06085": { l1: 152796, l2: 187075, l3: 221374, l4: 255652 },
      "53033": { l1: 111612, l2: 143104, l3: 174595, l4: 206086 },
      "48113": { l1: 95201, l2: 116896, l3: 138590, l4: 160284 },
      "00000": { l1: 0, l2: 0, l3: 0, l4: 0 },
    };
    const projectedMap = {
      "06085": { l1: 186289, l2: 225355, l3: 264421, l4: 303487 },
      "53033": { l1: 140821, l2: 177604, l3: 214386, l4: 251169 },
      "48113": { l1: 116325, l2: 141085, l3: 165844, l4: 190604 },
      "00000": { l1: 0, l2: 0, l3: 0, l4: 0 },
    };

    const summary = summarizeWageImpact(145000, currentMap, projectedMap);
    assert.deepEqual(summary, {
      totalCounties: 3,
      holds: 0,
      drop1: 2, // 53033: L2->L1, 48113: L3->L2
      drop2plus: 0,
      dropsBelowL1: 0,
      belowCurrentL1: 1, // 06085: below current L1
    });

    assert.equal(formatThresholdIncreasePct(152796, 186289), "+22%");
    assert.equal(formatThresholdIncreasePct(100000, 100000), "0%");
    assert.equal(formatThresholdIncreasePct(0, 100000), "");
  });
});
