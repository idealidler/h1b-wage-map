import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatSocCode, getBaseSocCode, getEmployerShardKey, getWageLevel } from "./soc.ts";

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
});
