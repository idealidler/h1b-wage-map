import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { FEDERAL_REGISTER_FAQ, FEDERAL_REGISTER_RULE_URL } from "./federalRegisterFaq.ts";

describe("Federal Register FAQ dataset", () => {
  it("contains valid questions, answers, and rule URL", () => {
    assert.ok(FEDERAL_REGISTER_RULE_URL.startsWith("https://www.federalregister.gov/"));
    assert.ok(FEDERAL_REGISTER_FAQ.length >= 10);

    for (const item of FEDERAL_REGISTER_FAQ) {
      assert.ok(item.q.trim().length > 10);
      assert.ok(item.a.trim().length > 20);
    }
  });
});
