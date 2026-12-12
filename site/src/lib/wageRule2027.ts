export const WAGE_RULE_2027_STORAGE_KEY = "wage-rule-2027-announcement-dismissed";
export const WAGE_RULE_2027_OPEN_EVENT = "h1b-wage-rule-2027:open";

export function openWageRuleAnnouncement(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(WAGE_RULE_2027_OPEN_EVENT));
}

export const WAGE_RULE_2027_FEDERAL_REGISTER_URL =
  "https://www.federalregister.gov/documents/2026/12/11/2026-25225/improving-wage-protections-for-the-temporary-and-permanent-employment-of-certain-foreign-nationals";

export interface WagePercentileShift {
  level: "Level I" | "Level II" | "Level III" | "Level IV";
  shortLabel: "L1" | "L2" | "L3" | "L4";
  currentLabel: string;
  newLabel: string;
  currentValue: number;
  newValue: number;
}

export const WAGE_RULE_2027_PERCENTILES: WagePercentileShift[] = [
  {
    level: "Level I",
    shortLabel: "L1",
    currentLabel: "17th",
    newLabel: "34th",
    currentValue: 17,
    newValue: 34,
  },
  {
    level: "Level II",
    shortLabel: "L2",
    currentLabel: "34th",
    newLabel: "52nd",
    currentValue: 34,
    newValue: 52,
  },
  {
    level: "Level III",
    shortLabel: "L3",
    currentLabel: "50th",
    newLabel: "70th",
    currentValue: 50,
    newValue: 70,
  },
  {
    level: "Level IV",
    shortLabel: "L4",
    currentLabel: "67th",
    newLabel: "88th",
    currentValue: 67,
    newValue: 88,
  },
];

export const WAGE_RULE_2027_DESCRIPTION =
  "The U.S. Department of Labor has finalized a rule increasing prevailing wage thresholds for H-1B sponsorship.";

export const WAGE_RULE_2027_KEY_POINTS = [
  {
    title: "Higher salary thresholds:",
    body: "Employers may need to offer higher salaries to qualify for the same prevailing wage level.",
  },
  {
    title: "H-1B lottery implications:",
    body: "The same offered salary could qualify for a lower wage level under the revised wage data, potentially resulting in fewer weighted lottery entries.",
  },
  {
    title: "Effective date:",
    body: "February 9, 2027. The new methodology applies prospectively to qualifying new filings.",
  },
] as const;

export const WAGE_RULE_2027_DATA_NOTICE = {
  heading: "Important Notice About Wage Data",
  intro:
    "This website currently displays prevailing wage data published by the U.S. Department of Labor (DOL) through its FLAG system. The updated wage thresholds under the new DOL rule have been finalized, but the revised occupation- and location-specific wage figures have not yet been published.",
  effectiveDateLead: "The new rule takes effect on ",
  effectiveDateHighlight: "February 9, 2027",
  effectiveDateTail:
    ". DOL is expected to provide updated wage data and implementation guidance ahead of or in connection with the effective date.",
  interimNote:
    "Until the updated data becomes available, wage estimates displayed on this website continue to reflect the currently published DOL dataset.",
  caveatLabel: "Please note:",
  caveatBody:
    "Results based on the current wage data may differ from the revised wage thresholds applicable to future H-1B filings.",
} as const;

export const WAGE_RULE_2027_DISCLAIMER =
  "Wage levels are not automatically downgraded by one tier. Actual classification depends on the occupation, geographic location, applicable wage data and job requirements. The impact on March 2027 H-1B registrations depends on the applicable USCIS implementation and wage data.";
