import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  findCountyWagesByFips,
  formatSocCode,
  getBaseSocCode,
  getEmployerShardKey,
  getEmployerYearlyTrend,
  getNextWageTierDelta,
  getWageLevel,
  hasValidWageThresholds,
  scopeEmployerSocOption,
  summarizeWageDistribution,
} from "./soc.ts";

describe("SOC and wage helpers", () => {
  it("normalizes SOC codes with .00 when omitted", () => {
    assert.equal(formatSocCode("15-1252"), "15-1252.00");
    assert.equal(formatSocCode("15-1252.00"), "15-1252.00");
    assert.equal(formatSocCode(" 15-1299.08 "), "15-1299.08");
    assert.equal(formatSocCode(""), "");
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
});
