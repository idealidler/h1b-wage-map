export interface FaqItem {
  q: string;
  a: string;
}

export const FEDERAL_REGISTER_RULE_URL =
  "https://www.federalregister.gov/documents/2025/12/29/2025-23853/weighted-selection-process-for-registrants-and-petitioners-seeking-to-file-cap-subject-h-1b";

export const FEDERAL_REGISTER_FAQ: FaqItem[] = [
  {
    q: "What is the new H-1B “weighted selection process”?",
    a: "Instead of a pure lottery, USCIS gives multiple entries to applicants with higher wage levels. Under the final rule, each unique beneficiary is entered into the H-1B pool once, but the number of entries depends on the wage level. If the proffered wage corresponds to OEWS Wage Level IV, the beneficiary gets 4 entries. Level III gives 3 entries, Level II gives 2 entries, and Level I gives 1 entry.",
  },
  {
    q: "When does this rule take effect?",
    a: "The DHS weighted selection rule took effect on February 27, 2026, starting with the FY 2027 cap season. USCIS announces exact annual registration dates on its website at least 30 days before registration opens.",
  },
  {
    q: "How long will the initial registration period be?",
    a: "The initial registration period will last at least 14 calendar days. USCIS will announce the start and end dates in advance.",
  },
  {
    q: "Who counts as a “unique beneficiary”?",
    a: "A unique beneficiary is each individual person seeking an H-1B. Even if multiple registrations are filed for the same person, USCIS counts that person only once.",
  },
  {
    q: "What information must be included in the registration?",
    a: "The registrant must provide the highest OEWS wage level the proffered wage meets, the relevant SOC code, the geographic area of employment, and the beneficiary’s valid passport or travel document details. The registrant must also certify the job offer is bona fide and the information is true.",
  },
  {
    q: "How do I pick the OEWS wage level on the registration?",
    a: "You must select the highest OEWS wage level (I through IV) such that the proffered wage is at least that level’s wage.",
  },
  {
    q: "My wage is based on a private survey or union contract (not OEWS). How do I select the level?",
    a: "For registration weighting, wages are still mapped to OEWS levels. If the non-OEWS wage is below OEWS Level I, select Wage Level I on registration. If higher, choose the highest OEWS level the wage equals or exceeds.",
  },
  {
    q: "What if there is no OEWS data for my job or location?",
    a: "If current OEWS data is unavailable, use Department of Labor prevailing wage guidance to determine the appropriate OEWS level.",
  },
  {
    q: "How do I handle multiple locations or multiple positions?",
    a: "If the beneficiary will work in more than one location or position, pick the lowest wage level that covers all locations or positions.",
  },
  {
    q: "What if the offered wage is a range?",
    a: "Use the bottom of the wage range to determine the level used at registration.",
  },
  {
    q: "What if there aren’t enough registrations to fill the cap?",
    a: "If USCIS receives fewer unique beneficiaries than available cap numbers, it may keep registration open and continue accepting registrations until enough are received.",
  },
  {
    q: "What if there are too many registrations?",
    a: "If there are more unique beneficiaries than visas, USCIS stops accepting new registrations and runs the weighted lottery using wage-level entry counts.",
  },
  {
    q: "Are there separate rules for the master’s (advanced degree) cap?",
    a: "Yes. The advanced degree exemption remains and follows similar rules. If registrations exceed available exemption numbers, USCIS uses the same weighted framework.",
  },
  {
    q: "What do I need to file an H-1B petition after selection?",
    a: "A petition can be filed only if based on a selected, valid registration. Petition information must match key registration details, and the offered wage must meet requirements tied to the selected wage level.",
  },
  {
    q: "Can I change the named beneficiary after registration?",
    a: "No. The petition must be for the same beneficiary named in the selected registration.",
  },
  {
    q: "What if the registration or petition information is inaccurate or fraudulent?",
    a: "USCIS can deny or revoke petitions tied to false or misleading registration information. Registrants must certify that each registration is for a bona fide job offer and that submitted information is truthful.",
  },
  {
    q: "What is meant by a “bona fide job offer”?",
    a: "A bona fide job offer means a real, genuine employment offer for a specialty occupation. The final rule explicitly requires a valid registration to represent a bona fide offer.",
  },
  {
    q: "How do I find my SOC code if my internal job title differs?",
    a: "Match your actual day-to-day job duties—not your internal company title—against BLS/O*NET occupation descriptions. If you already have a certified Form ETA-9035 (LCA), Section B lists the exact SOC code filed. You can also search past certified filings by company name and title on our Employer SOC Lookup tool (/employers) to see which SOC codes your employer commonly uses.",
  },
  {
    q: "What is the difference between historical LCA filings and active OFLC prevailing wage thresholds?",
    a: "Active DOL OFLC prevailing wage tables (07/2026–06/2027 series) set the current Level I–IV minimum wage floors by SOC code and county. Historical certified LCA filings (FY 2022–2026 Q3) show what employers filed in prior years—useful for discovering SOC codes and typical filing volume, but not a substitute for active OFLC wage thresholds.",
  },
  {
    q: "How are hourly pay rates converted to annual salary, and are bonuses or equity included?",
    a: "For full-time prevailing wage comparisons, hourly rates are annualized using 2,080 hours per year (40 hours/week × 52 weeks). Generally, only guaranteed base pay (cash wages paid unconditionally) counts toward meeting the required wage level; discretionary bonuses, RSUs, stock options, and non-cash benefits are excluded.",
  },
];
