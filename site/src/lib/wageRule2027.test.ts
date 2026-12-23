import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  WAGE_RULE_2027_AFFECTED,
  WAGE_RULE_2027_DATA_NOTICE,
  WAGE_RULE_2027_DESCRIPTION,
  WAGE_RULE_2027_DISCLAIMER,
  WAGE_RULE_2027_FAQ,
  WAGE_RULE_2027_FEDERAL_REGISTER_URL,
  WAGE_RULE_2027_MODAL_DATA_NOTE,
  WAGE_RULE_2027_MODAL_TAKEAWAY,
  WAGE_RULE_2027_NOT_AFFECTED,
  WAGE_RULE_2027_PAGE_PATH,
  WAGE_RULE_2027_PERCENTILES,
  WAGE_RULE_2027_RULE_OF_THUMB,
  WAGE_RULE_2027_TIMELINE,
  WAGE_RULE_2027_TLDR,
} from "./wageRule2027.ts";

describe("H-1B Wage Rule 2027 content", () => {
  it("matches the official DOL percentile shifts, route path, and Federal Register URL", () => {
    assert.equal(WAGE_RULE_2027_PAGE_PATH, "/wage-rule-2027");
    assert.equal(
      WAGE_RULE_2027_FEDERAL_REGISTER_URL,
      "https://www.federalregister.gov/documents/2026/12/11/2026-25225/improving-wage-protections-for-the-temporary-and-permanent-employment-of-certain-foreign-nationals"
    );

    assert.deepEqual(
      WAGE_RULE_2027_PERCENTILES.map((row) => [row.level, row.currentLabel, row.newLabel]),
      [
        ["Level I", "17th", "34th"],
        ["Level II", "34th", "~52nd"],
        ["Level III", "50th", "~70th"],
        ["Level IV", "67th", "88th"],
      ]
    );
  });

  it("stays strictly H-1B focused with zero PERM or green card mentions in visible copy", () => {
    const allCopy = [
      WAGE_RULE_2027_DESCRIPTION,
      WAGE_RULE_2027_MODAL_TAKEAWAY,
      WAGE_RULE_2027_MODAL_DATA_NOTE,
      WAGE_RULE_2027_DISCLAIMER,
      ...WAGE_RULE_2027_TLDR.map((i) => `${i.label} ${i.text}`),
      ...WAGE_RULE_2027_TIMELINE.map((i) => `${i.date} ${i.title} ${i.detail}`),
      ...WAGE_RULE_2027_AFFECTED,
      ...WAGE_RULE_2027_NOT_AFFECTED,
      ...WAGE_RULE_2027_RULE_OF_THUMB.map((r) => `${r.future} ${r.estimate} ${r.note}`),
      JSON.stringify(WAGE_RULE_2027_DATA_NOTICE),
      ...WAGE_RULE_2027_FAQ.map((f) => `${f.q} ${f.a}`),
    ]
      .join(" ")
      .toLowerCase();

    assert.equal(allCopy.includes("perm"), false);
    assert.equal(allCopy.includes("green card"), false);
    assert.equal(allCopy.includes("eb-2"), false);
    assert.equal(allCopy.includes("eb-3"), false);
    assert.ok(WAGE_RULE_2027_FAQ.length >= 5);
    assert.ok(WAGE_RULE_2027_DISCLAIMER.includes("not automatically downgraded by one tier"));
  });
});
