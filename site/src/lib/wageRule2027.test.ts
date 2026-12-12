import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  WAGE_RULE_2027_DATA_NOTICE,
  WAGE_RULE_2027_DESCRIPTION,
  WAGE_RULE_2027_DISCLAIMER,
  WAGE_RULE_2027_FEDERAL_REGISTER_URL,
  WAGE_RULE_2027_KEY_POINTS,
  WAGE_RULE_2027_PERCENTILES,
} from "./wageRule2027.ts";

describe("H-1B Wage Rule 2027 announcement content", () => {
  it("matches the official DOL percentile shifts and Federal Register URL", () => {
    assert.equal(
      WAGE_RULE_2027_FEDERAL_REGISTER_URL,
      "https://www.federalregister.gov/documents/2026/12/11/2026-25225/improving-wage-protections-for-the-temporary-and-permanent-employment-of-certain-foreign-nationals"
    );

    assert.deepEqual(
      WAGE_RULE_2027_PERCENTILES.map((row) => [row.level, row.currentLabel, row.newLabel]),
      [
        ["Level I", "17th", "34th"],
        ["Level II", "34th", "52nd"],
        ["Level III", "50th", "70th"],
        ["Level IV", "67th", "88th"],
      ]
    );
  });

  it("includes H-1B-only takeaways, wage data notice, and accurate clarification disclaimer", () => {
    assert.equal(WAGE_RULE_2027_KEY_POINTS.length, 3);
    assert.equal(WAGE_RULE_2027_DESCRIPTION.includes("PERM"), false);
    assert.equal(
      WAGE_RULE_2027_KEY_POINTS.some((point) =>
        `${point.title} ${point.body}`.toUpperCase().includes("PERM")
      ),
      false
    );
    assert.equal(WAGE_RULE_2027_DATA_NOTICE.caveatBody.toUpperCase().includes("PERM"), false);
    assert.ok(WAGE_RULE_2027_DATA_NOTICE.intro.includes("FLAG system"));
    assert.ok(WAGE_RULE_2027_DISCLAIMER.includes("not automatically downgraded by one tier"));
    assert.ok(WAGE_RULE_2027_DISCLAIMER.includes("March 2027 H-1B registrations"));
  });
});
