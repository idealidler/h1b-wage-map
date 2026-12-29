import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  bucketAnnualSalary,
  normalizeCfWebAnalyticsToken,
  normalizeGaMeasurementId,
  trackEvent,
} from "./analytics.ts";

describe("analytics helpers", () => {
  it("validates GA4 measurement IDs strictly", () => {
    assert.equal(normalizeGaMeasurementId("G-ABC1234567"), "G-ABC1234567");
    assert.equal(normalizeGaMeasurementId("  G-XYZ999  "), "G-XYZ999");
    assert.equal(normalizeGaMeasurementId("UA-12345-1"), null);
    assert.equal(normalizeGaMeasurementId("G-123';alert(1)//"), null);
    assert.equal(normalizeGaMeasurementId(""), null);
    assert.equal(normalizeGaMeasurementId(undefined), null);
  });

  it("validates Cloudflare Web Analytics tokens safely", () => {
    assert.equal(normalizeCfWebAnalyticsToken("0123456789abcdef0123456789abcdef"), "0123456789abcdef0123456789abcdef");
    assert.equal(normalizeCfWebAnalyticsToken("short"), null);
    assert.equal(normalizeCfWebAnalyticsToken(undefined), null);
  });

  it("buckets annual salary without exposing raw PII", () => {
    assert.equal(bucketAnnualSalary(null), "unset");
    assert.equal(bucketAnnualSalary(0), "unset");
    assert.equal(bucketAnnualSalary(79_999), "under_80k");
    assert.equal(bucketAnnualSalary(95_000), "80k_99k");
    assert.equal(bucketAnnualSalary(129_999), "100k_129k");
    assert.equal(bucketAnnualSalary(145_000), "130k_159k");
    assert.equal(bucketAnnualSalary(185_000), "160k_199k");
    assert.equal(bucketAnnualSalary(220_000), "200k_249k");
    assert.equal(bucketAnnualSalary(300_000), "250k_plus");
  });

  it("no-ops safely when window.gtag is unavailable", () => {
    assert.equal(trackEvent("share_link_copied", { status: "copied" }), false);
  });

  it("dispatches sanitized events to window.gtag when available", () => {
    const calls: unknown[][] = [];
    const prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: { gtag: (...args: unknown[]) => void } }).window = {
      gtag: (...args: unknown[]) => {
        calls.push(args);
      },
    };
    try {
      const sent = trackEvent("county_selected", {
        fips: "53033",
        state_code: "WA",
        soc_code: "15-1252",
        optional_missing: undefined,
      });
      assert.equal(sent, true);
      assert.deepEqual(calls, [
        ["event", "county_selected", { fips: "53033", state_code: "WA", soc_code: "15-1252" }],
      ]);
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = prevWindow;
      }
    }
  });
});
