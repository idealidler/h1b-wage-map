import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DHS_BASELINE_SINGLE_ENTRY_ODDS,
  calculateDowngradeImpact,
  calculateTierOdds,
  evaluateFallbackPathways,
  formatPercent,
  formatSignedPoints,
  parseSimulatorQueryParams,
} from "./lotterySimulator.ts";

describe("lotterySimulator math engine", () => {
  it("reproduces DHS FR Doc. 2025-23853 blended baseline probabilities at 0% compression", () => {
    const baseParams = {
      capTrack: "blended" as const,
      attempts: 1,
      poolCompressionPct: 0,
      mastersShare: 0.45,
      baselineSingleEntryOdds: DHS_BASELINE_SINGLE_ENTRY_ODDS,
    };

    assert.equal(formatPercent(calculateTierOdds(1, baseParams).selectedSingleYearOdds, 2), "15.29%");
    assert.equal(formatPercent(calculateTierOdds(2, baseParams).selectedSingleYearOdds, 2), "30.58%");
    assert.equal(formatPercent(calculateTierOdds(3, baseParams).selectedSingleYearOdds, 2), "45.87%");
    assert.equal(formatPercent(calculateTierOdds(4, baseParams).selectedSingleYearOdds, 2), "61.16%");
  });

  it("models higher odds for U.S. Master's Cap vs Regular Cap only while keeping both bounded", () => {
    const base = {
      attempts: 1,
      poolCompressionPct: 0,
      mastersShare: 0.45,
      baselineSingleEntryOdds: DHS_BASELINE_SINGLE_ENTRY_ODDS,
    };

    for (const level of [1, 2, 3, 4] as const) {
      const reg = calculateTierOdds(level, { ...base, capTrack: "regular" });
      const masters = calculateTierOdds(level, { ...base, capTrack: "masters" });
      assert.ok(masters.selectedSingleYearOdds > reg.selectedSingleYearOdds, `Level ${level} Master's > Regular`);
      assert.ok(masters.selectedSingleYearOdds <= 0.99, `Level ${level} <= 99%`);
      assert.ok(reg.selectedSingleYearOdds > 0, `Level ${level} > 0%`);
    }
  });

  it("increases single-year odds when pool compresses and decreases when pool grows", () => {
    const common = {
      capTrack: "blended" as const,
      attempts: 1,
      mastersShare: 0.45,
      baselineSingleEntryOdds: DHS_BASELINE_SINGLE_ENTRY_ODDS,
    };

    const grew = calculateTierOdds(2, { ...common, poolCompressionPct: -15 });
    const base = calculateTierOdds(2, { ...common, poolCompressionPct: 0 });
    const shrunk = calculateTierOdds(2, { ...common, poolCompressionPct: 25 });

    assert.ok(grew.selectedSingleYearOdds < base.selectedSingleYearOdds);
    assert.ok(shrunk.selectedSingleYearOdds > base.selectedSingleYearOdds);
    assert.ok(shrunk.deltaVsDhsBaselinePts > 0);
  });

  it("computes accurate cumulative multi-year odds: 1 - (1 - p)^n", () => {
    const res = calculateTierOdds(2, {
      capTrack: "blended",
      attempts: 3,
      poolCompressionPct: 0,
      mastersShare: 0.45,
      baselineSingleEntryOdds: DHS_BASELINE_SINGLE_ENTRY_ODDS,
    });
    const expected = 1 - Math.pow(1 - 0.3058, 3);
    assert.ok(Math.abs(res.cumulativeOdds - expected) < 1e-6);
    assert.ok(Math.abs(res.cumulativeOdds + res.missAllOdds - 1) < 1e-9);
  });

  it("calculates exact break-even pool compression for tier downgrades", () => {
    const params = {
      capTrack: "blended" as const,
      attempts: 1,
      poolCompressionPct: 20,
      mastersShare: 0.45,
      baselineSingleEntryOdds: DHS_BASELINE_SINGLE_ENTRY_ODDS,
    };

    const l2ToL1 = calculateDowngradeImpact(2, 1, params);
    assert.equal(l2ToL1.entriesDelta, -1);
    assert.equal(l2ToL1.breakEvenPoolCompressionPct, 50);
    assert.ok(l2ToL1.netDeltaPts < 0); // 20% compression is not enough to offset L2 -> L1

    const l3ToL2 = calculateDowngradeImpact(3, 2, params);
    assert.equal(l3ToL2.breakEvenPoolCompressionPct, 33.3);

    const l4ToL3 = calculateDowngradeImpact(4, 3, params);
    assert.equal(l4ToL3.breakEvenPoolCompressionPct, 25);

    const l1ToBelow = calculateDowngradeImpact(1, 0, params);
    assert.equal(l1ToBelow.breakEvenPoolCompressionPct, 100);
    assert.equal(l1ToBelow.toOddsCompressed, 0);

    const holds = calculateDowngradeImpact(3, 3, { ...params, poolCompressionPct: 0 });
    assert.equal(holds.breakEvenPoolCompressionPct, 0);
    assert.equal(holds.netDeltaPts, 0);
  });

  it("parses and clamps simulator query parameters safely", () => {
    assert.deepEqual(
      parseSimulatorQueryParams({
        level: "3",
        projectedLevel: "2",
        cap: "masters",
        attempts: "3",
        compression: "25",
        mastersShare: "50",
      }),
      {
        wageLevel: 3,
        projectedLevel: 2,
        capTrack: "masters",
        attempts: 3,
        poolCompressionPct: 25,
        mastersShare: 0.5,
      }
    );

    assert.deepEqual(
      parseSimulatorQueryParams({
        level: "9",
        cap: "invalid",
        attempts: "99",
        compression: "999",
        mastersShare: "0.05",
      }),
      {
        poolCompressionPct: 50,
        mastersShare: 0.3,
      }
    );
  });

  it("formats signed point deltas cleanly without -0.0", () => {
    assert.equal(formatSignedPoints(-0.001), "0.0 pts");
    assert.equal(formatSignedPoints(12.34), "+12.3 pts");
    assert.equal(formatSignedPoints(-8.56), "-8.6 pts");
  });

  it("prioritizes matching fallback pathways based on user signals", () => {
    const academic = evaluateFallbackPathways(
      {
        capExemptEmployer: true,
        advancedDegree: true,
        researchOrAwards: true,
        multinationalAbroad: false,
        treatyCitizen: false,
        lowOptRunway: true,
      },
      1,
      0.38
    );

    const capExempt = academic.find((p) => p.id === "cap-exempt-h1b");
    const niw = academic.find((p) => p.id === "eb2-niw");
    const o1a = academic.find((p) => p.id === "o1a");
    const l1 = academic.find((p) => p.id === "l1");

    assert.equal(capExempt?.fit, "strong");
    assert.equal(niw?.fit, "strong");
    assert.equal(o1a?.fit, "strong");
    assert.equal(l1?.fit, "conditional");
    // Strong recommendations should sort ahead of conditional items
    assert.ok(academic.indexOf(capExempt!) < academic.indexOf(l1!));
  });
});
