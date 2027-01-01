import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  TITLE_SUFFIX,
  buildPageMetadata,
  buildSocMeta,
  buildStateMeta,
} from "./seoMetadata.ts";
import { TOP_CITIES } from "./seoContent.ts";
import {
  buildBreadcrumbJsonLd,
  buildDatasetJsonLd,
  buildHomepageSoftwareAppJsonLd,
  buildTechArticleJsonLd,
} from "./seoSchemas.ts";

const US_STATES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California",
  CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia",
  FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois",
  IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana",
  ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota",
  MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada",
  NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York",
  NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon",
  PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota",
  TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia",
  WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};

describe("seoMetadata", () => {
  it("populates complete OpenGraph, Twitter, and canonical metadata", () => {
    const meta = buildPageMetadata({
      title: "H-1B Weighted Lottery FAQ (FY27 & FY28)",
      description: "Clear answers on H-1B weighted selection.",
      path: "/faq",
    });
    assert.equal(meta.alternates?.canonical, "/faq");
    assert.equal(meta.openGraph?.url, `${SITE_URL}/faq`);
    assert.equal(meta.openGraph?.siteName, SITE_NAME);
    assert.equal(meta.openGraph?.locale, "en_US");
    assert.equal(meta.openGraph?.title, `H-1B Weighted Lottery FAQ (FY27 & FY28)${TITLE_SUFFIX}`);
    assert.deepEqual(meta.openGraph?.images, [DEFAULT_OG_IMAGE]);
    assert.equal(meta.twitter?.title, `H-1B Weighted Lottery FAQ (FY27 & FY28)${TITLE_SUFFIX}`);
  });

  it("keeps all 51 state titles <= 60c and descriptions <= 156c", () => {
    const seenTitles = new Set<string>();
    for (const [code, name] of Object.entries(US_STATES)) {
      const { title, description } = buildStateMeta(code, name);
      const rendered = `${title}${TITLE_SUFFIX}`;
      assert.ok(rendered.length <= 60, `${code} title too long (${rendered.length}c): ${rendered}`);
      assert.ok(description.length <= 156, `${code} desc too long (${description.length}c): ${description}`);
      assert.ok(!seenTitles.has(rendered), `Duplicate state title: ${rendered}`);
      seenTitles.add(rendered);
    }
  });

  it("keeps all 50 SOC titles <= 60c and descriptions <= 156c", () => {
    const topSocs = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "src", "lib", "topSocs.json"), "utf8")
    ) as { soc: string; title: string }[];
    const seenTitles = new Set<string>();
    for (const item of topSocs) {
      const { title, description } = buildSocMeta(item.soc, item.title);
      const rendered = `${title}${TITLE_SUFFIX}`;
      assert.ok(rendered.length <= 60, `${item.soc} title too long (${rendered.length}c): ${rendered}`);
      assert.ok(description.length <= 156, `${item.soc} desc too long (${description.length}c): ${description}`);
      assert.ok(rendered.startsWith(item.soc), `${item.soc} title should front-load SOC code: ${rendered}`);
      assert.ok(!seenTitles.has(rendered), `Duplicate SOC title: ${rendered}`);
      seenTitles.add(rendered);
    }
  });

  it("keeps all 12 city pages unique by FIPS and within metadata limits", () => {
    const seenFips = new Set<string>();
    const seenSlugs = new Set<string>();
    const seenTitles = new Set<string>();
    assert.equal(TOP_CITIES.length, 12);
    for (const city of TOP_CITIES) {
      assert.ok(!seenFips.has(city.fips), `Duplicate FIPS: ${city.fips}`);
      assert.ok(!seenSlugs.has(city.slug), `Duplicate slug: ${city.slug}`);
      seenFips.add(city.fips);
      seenSlugs.add(city.slug);
      const rendered = `${city.shortTitle}${TITLE_SUFFIX}`;
      const desc = `${city.descriptionNote} H-1B Level 1–4 wages for top 20 SOC codes. Compare 2026–27 DOL OFLC vs. Est. Feb 2027 & ${city.state} medians.`;
      assert.ok(rendered.length <= 60, `${city.slug} title too long (${rendered.length}c): ${rendered}`);
      assert.ok(desc.length <= 156, `${city.slug} desc too long (${desc.length}c): ${desc}`);
      assert.ok(!seenTitles.has(rendered), `Duplicate city title: ${rendered}`);
      seenTitles.add(rendered);
    }
  });

  it("builds valid BreadcrumbList, Dataset, TechArticle, and homepage SoftwareApplication schemas", () => {
    const bc = buildBreadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "FAQ", path: "/faq" }]);
    assert.equal(bc["@type"], "BreadcrumbList");
    assert.equal(bc.itemListElement.length, 2);
    const ds = buildDatasetJsonLd({ name: "Test", description: "Desc", path: "/states/ca" });
    assert.equal(ds["@type"], "Dataset");
    assert.equal(ds.url, `${SITE_URL}/states/ca`);
    const art = buildTechArticleJsonLd({
      headline: "H",
      description: "D",
      path: "/wage-levels-explained",
      datePublished: "2026-12-28",
      dateModified: "2026-12-28",
    });
    assert.equal(art["@type"], "TechArticle");
    const app = buildHomepageSoftwareAppJsonLd();
    assert.equal(app["@type"], "SoftwareApplication");
    assert.equal(app.url, SITE_URL);
  });

  it("keeps the lottery odds simulator metadata within SEO limits", () => {
    const title = "H-1B Weighted Lottery Odds Simulator";
    const description =
      "Simulate H-1B Level 1–4 weighted lottery odds, Master's cap, Feb 2027 pool compression & 3-year OPT chances. Compare NIW, O-1 & cap-exempt fallbacks.";
    const rendered = `${title}${TITLE_SUFFIX}`;
    assert.ok(rendered.length <= 60, `Simulator title too long (${rendered.length}c): ${rendered}`);
    assert.ok(description.length <= 156, `Simulator desc too long (${description.length}c): ${description}`);
  });
});
