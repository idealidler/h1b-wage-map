import type { FaqItem } from "./federalRegisterFaq.ts";

export const WAGE_RULE_2027_STORAGE_KEY = "wage-rule-2027-announcement-dismissed";
export const WAGE_RULE_2027_OPEN_EVENT = "h1b-wage-rule-2027:open";

export function openWageRuleAnnouncement(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(WAGE_RULE_2027_OPEN_EVENT));
}

export const WAGE_RULE_2027_PAGE_PATH = "/wage-rule-2027";
export const WAGE_RULE_2027_FEDERAL_REGISTER_URL =
  "https://www.federalregister.gov/documents/2026/12/11/2026-25225/improving-wage-protections-for-the-temporary-and-permanent-employment-of-certain-foreign-nationals";

export interface WagePercentileShift {
  level: "Level I" | "Level II" | "Level III" | "Level IV";
  shortLabel: "L1" | "L2" | "L3" | "L4";
  lotteryWeight: string;
  currentLabel: string;
  newLabel: string;
  currentValue: number;
  newValue: number;
  pointJump: number;
}

export const WAGE_RULE_2027_PERCENTILES: WagePercentileShift[] = [
  {
    level: "Level I",
    shortLabel: "L1",
    lotteryWeight: "1x entry",
    currentLabel: "17th",
    newLabel: "34th",
    currentValue: 17,
    newValue: 34,
    pointJump: 17,
  },
  {
    level: "Level II",
    shortLabel: "L2",
    lotteryWeight: "2x entries",
    currentLabel: "34th",
    newLabel: "~52nd",
    currentValue: 34,
    newValue: 52,
    pointJump: 18,
  },
  {
    level: "Level III",
    shortLabel: "L3",
    lotteryWeight: "3x entries",
    currentLabel: "50th",
    newLabel: "~70th",
    currentValue: 50,
    newValue: 70,
    pointJump: 20,
  },
  {
    level: "Level IV",
    shortLabel: "L4",
    lotteryWeight: "4x entries",
    currentLabel: "67th",
    newLabel: "88th",
    currentValue: 67,
    newValue: 88,
    pointJump: 21,
  },
];

export const WAGE_RULE_2027_DESCRIPTION =
  "DOL is raising Level I–IV prevailing wage percentiles starting February 9, 2027, affecting future H-1B filings and March 2027 lottery weighting.";

export const WAGE_RULE_2027_MODAL_TAKEAWAY =
  "Higher wage cutoffs mean the same offered salary could map to a lower wage tier (fewer weighted lottery entries) once DOL publishes revised 2027 wage figures.";

export const WAGE_RULE_2027_MODAL_DATA_NOTE =
  "Map shows active DOL OFLC wages (07/2026–06/2027) alongside an optional Est. Feb 2027 modeled toggle until DOL publishes official 2027 figures.";

export const WAGE_RULE_2027_TLDR = [
  {
    label: "Higher Wage Floors",
    text: "Starting February 9, 2027, H-1B OEWS prevailing wage cutoffs rise across all four levels (17th–67th up to 34th–88th percentile).",
  },
  {
    label: "March 2027 Lottery Link",
    text: "If your base salary clears a lower tier under the new cutoffs, you could receive fewer weighted entries (1x–4x) in the FY 2028 cap lottery.",
  },
  {
    label: "What You See Today",
    text: "Our map defaults to active DOL FLAG data (07/2026–06/2027) and adds a parallel Est. Feb 2027 modeled view so you can compare both until DOL publishes official 2027 dollar tables.",
  },
] as const;

export const WAGE_RULE_2027_TIMELINE = [
  {
    date: "Dec 11, 2026",
    title: "Final DOL Rule Published",
    detail: "Published in the Federal Register (FR Doc. 2026-25225, 91 FR 82032) updating BLS OEWS wage percentiles.",
  },
  {
    date: "Feb 9, 2027",
    title: "New Wage Rule Takes Effect",
    detail: "Revised 34th / ~52nd / ~70th / 88th percentile floors (Level II and III interpolated in equal thirds per INA § 212(p)(4)) apply prospectively to new H-1B LCAs filed on or after this date.",
  },
  {
    date: "March 2027",
    title: "FY 2028 H-1B Cap Registration",
    detail: "Weighted lottery selection (1x–4x entries) aligns with OEWS wage levels, subject to USCIS implementation and published DOL wage data.",
  },
] as const;

export const WAGE_RULE_2027_AFFECTED = [
  "March 2027 (FY 2028) H-1B cap registrations and cap-subject petitions filed after the new wage data takes effect.",
  "New H-1B hires and employer transfers (change of employer) requiring a new LCA filed on or after February 9, 2027.",
  "H-1B extensions, amendments, or worksite location changes that require filing a new LCA on or after February 9, 2027.",
  "Roles currently sitting near a Level I, II, or III dollar cutoff where the employer plans a new H-1B filing in 2027.",
] as const;

export const WAGE_RULE_2027_NOT_AFFECTED = [
  "Already-certified H-1B LCAs submitted before February 9, 2027 remain valid for their certified validity period.",
  "Already-approved H-1B petitions (or petitions backed by an LCA certified before February 9, 2027) are not reopened or revoked.",
  "Current H-1B holders do not lose status or automatically require a mid-petition salary increase on February 9, 2027.",
  "Occupations where offered pay already exceeds the new local threshold—not every role automatically drops a level.",
] as const;

export const WAGE_RULE_2027_DATA_NOTICE = {
  heading: "About the Wage Data Shown on H1B Wage Map Today",
  intro:
    "H1B Wage Map defaults to official prevailing wage data published by the U.S. Department of Labor (DOL) through its FLAG system (07/2026–06/2027 series), and includes a separate Est. Feb 2027 modeled view built from the finalized percentile rule. Official occupation- and county-specific February 2027 dollar figures have not yet been published by DOL.",
  effectiveDateLead: "The new rule takes effect on ",
  effectiveDateHighlight: "February 9, 2027",
  effectiveDateTail:
    ". DOL is expected to publish updated FLAG wage data and implementation guidance ahead of or in connection with the effective date.",
  interimNote:
    "Every Est. Feb 2027 number on the map, national impact strip, county comparison tray, and top 50 SOC pages is clearly labeled as a modeled estimate—never presented as an official DOL dollar table.",
  caveatLabel: "Please note:",
  caveatBody:
    "Both current 2026–27 benchmarks and modeled Est. Feb 2027 projections may differ from the official wage thresholds DOL publishes for future H-1B filings.",
} as const;

export const WAGE_RULE_2027_DISCLAIMER =
  "Wage levels are not automatically downgraded by one tier. Actual classification depends on your SOC occupation, county wage distribution, applicable DOL wage data, and job requirements. Exact impact on March 2027 H-1B registrations also depends on USCIS implementation and published FLAG figures.";

export const WAGE_RULE_2027_RULE_OF_THUMB = [
  {
    future: "Feb 2027 Level I (34th)",
    estimate: "≈ Today's Level II (34th) on the map",
    note: "Exact percentile match today (same 34th percentile anchor).",
  },
  {
    future: "Feb 2027 Level II (~52nd)",
    estimate: "Slightly above Today's Level III (50th)",
    note: "Equal-thirds interpolation between 34th and 88th, just past the local median.",
  },
  {
    future: "Feb 2027 Level III (~70th)",
    estimate: "Slightly above Today's Level IV (67th)",
    note: "Equal-thirds interpolation; requires pay above what clears Level IV today.",
  },
  {
    future: "Feb 2027 Level IV (88th)",
    estimate: "Well above Today's Level IV (67th)",
    note: "No direct column today; significantly higher top-tier cutoff.",
  },
] as const;

export const WAGE_RULE_2027_FAQ: FaqItem[] = [
  {
    q: "Does my H-1B wage level automatically drop by one tier on February 9, 2027?",
    a: "No. While Level I moves to the current Level II percentile (34th), new Level II (~52nd via equal-thirds interpolation) sits slightly above old Level III (50th), and new Level III (~70th) sits above old Level IV (67th). Because dollar jumps vary by occupation and county pay spread, your tier must be checked against the published dollar threshold for your exact SOC and location.",
  },
  {
    q: "How does this affect the March 2027 (FY 2028) H-1B lottery?",
    a: "USCIS weights H-1B cap registrations from 1 entry (Level I) up to 4 entries (Level IV) based on the highest OEWS wage level your offered base salary meets or exceeds. Because the rule takes effect February 9, 2027—right before March 2027 registration—higher wage floors mean the same salary may qualify for fewer lottery entries unless offered pay increases.",
  },
  {
    q: "Does this affect my current H-1B job or force an immediate raise on February 9, 2027?",
    a: "No. The rule applies prospectively only. Already-certified H-1B LCAs and approved H-1B petitions from before February 9, 2027 remain valid. The new thresholds only apply when your employer files a new H-1B LCA (such as for a transfer, cap petition, extension, or worksite change) on or after February 9, 2027.",
  },
  {
    q: "When will H1B Wage Map update with the new dollar amounts?",
    a: "DOL has finalized the percentile formula in Federal Register Document 2026-25225, but has not yet released the occupation-by-county dollar files in its FLAG system. As soon as DOL publishes the updated wage dataset around February 2027, H1B Wage Map will update the county calculations.",
  },
  {
    q: "How can I prepare today using H1B Wage Map?",
    a: "Find your official SOC code (or look it up from historical company filings on Find SOC by Employer), enter your annual or hourly base pay, and switch between Current (2026–27) and Est. Feb 2027 on the Wage Map. You can also inspect the national county impact strip, see how much extra pay holds your current tier in a selected county, pin up to 4 counties side by side with CSV export, browse state and top 50 SOC pages, and share full deep links.",
  },
  {
    q: "What happens if an H-1B registration lists multiple worksites or a salary range?",
    a: "Under the H-1B weighted selection rule, employers must use the bottom of any salary range and the lowest qualifying OEWS wage level across all intended work locations. On the Wage Map, pin up to 4 counties and enter an optional salary range minimum in the comparison tray to automatically identify the lowest qualifying tier and limiting location. Once selected, the final H-1B petition must match the SOC code, location, and at least the wage level stated on the registration.",
  },
];
