export interface CityConfig {
  slug: string;
  city: string;
  metroLabel: string;
  county: string;
  fips: string;
  state: string;
  stateName: string;
  shortTitle: string;
  descriptionNote: string;
}

/**
 * 12 high-demand H-1B metro/county hubs — every slug maps to a UNIQUE county FIPS
 * verified against site/public/counties.json (no duplicate tables across slugs).
 */
export const TOP_CITIES: CityConfig[] = [
  {
    slug: "seattle-wa",
    city: "Seattle",
    metroLabel: "Seattle, Bellevue & Redmond",
    county: "King County",
    fips: "53033",
    state: "WA",
    stateName: "Washington",
    shortTitle: "Seattle H-1B Wage Levels (King County)",
    descriptionNote: "Seattle, Bellevue & Redmond (King County, WA)",
  },
  {
    slug: "san-francisco-ca",
    city: "San Francisco",
    metroLabel: "San Francisco",
    county: "San Francisco County",
    fips: "06075",
    state: "CA",
    stateName: "California",
    shortTitle: "San Francisco H-1B Wage Levels",
    descriptionNote: "San Francisco County, CA",
  },
  {
    slug: "san-jose-santa-clara-ca",
    city: "San Jose & Santa Clara",
    metroLabel: "San Jose, Sunnyvale & Mountain View",
    county: "Santa Clara County",
    fips: "06085",
    state: "CA",
    stateName: "California",
    shortTitle: "San Jose & Santa Clara H-1B Wages",
    descriptionNote: "San Jose & Santa Clara County, CA",
  },
  {
    slug: "fremont-alameda-ca",
    city: "Fremont & Oakland",
    metroLabel: "Fremont, Oakland & Berkeley",
    county: "Alameda County",
    fips: "06001",
    state: "CA",
    stateName: "California",
    shortTitle: "Alameda County H-1B Wage Levels",
    descriptionNote: "Fremont, Oakland & Berkeley (Alameda County, CA)",
  },
  {
    slug: "new-york-ny",
    city: "New York City",
    metroLabel: "Manhattan / New York City",
    county: "New York County",
    fips: "36061",
    state: "NY",
    stateName: "New York",
    shortTitle: "NYC H-1B Wage Levels (Manhattan)",
    descriptionNote: "New York City / Manhattan (New York County, NY)",
  },
  {
    slug: "austin-tx",
    city: "Austin",
    metroLabel: "Austin",
    county: "Travis County",
    fips: "48453",
    state: "TX",
    stateName: "Texas",
    shortTitle: "Austin H-1B Wage Levels (Travis Co.)",
    descriptionNote: "Austin (Travis County, TX)",
  },
  {
    slug: "dallas-tx",
    city: "Dallas",
    metroLabel: "Dallas & Irving",
    county: "Dallas County",
    fips: "48113",
    state: "TX",
    stateName: "Texas",
    shortTitle: "Dallas H-1B Wage Levels (Dallas Co.)",
    descriptionNote: "Dallas & Irving (Dallas County, TX)",
  },
  {
    slug: "houston-tx",
    city: "Houston",
    metroLabel: "Houston",
    county: "Harris County",
    fips: "48201",
    state: "TX",
    stateName: "Texas",
    shortTitle: "Houston H-1B Wage Levels (Harris Co.)",
    descriptionNote: "Houston (Harris County, TX)",
  },
  {
    slug: "boston-ma",
    city: "Boston",
    metroLabel: "Boston",
    county: "Suffolk County",
    fips: "25025",
    state: "MA",
    stateName: "Massachusetts",
    shortTitle: "Boston H-1B Wage Levels (Suffolk Co.)",
    descriptionNote: "Boston (Suffolk County, MA)",
  },
  {
    slug: "chicago-il",
    city: "Chicago",
    metroLabel: "Chicago",
    county: "Cook County",
    fips: "17031",
    state: "IL",
    stateName: "Illinois",
    shortTitle: "Chicago H-1B Wage Levels (Cook Co.)",
    descriptionNote: "Chicago (Cook County, IL)",
  },
  {
    slug: "san-diego-ca",
    city: "San Diego",
    metroLabel: "San Diego",
    county: "San Diego County",
    fips: "06073",
    state: "CA",
    stateName: "California",
    shortTitle: "San Diego H-1B Wage Levels",
    descriptionNote: "San Diego County, CA",
  },
  {
    slug: "atlanta-ga",
    city: "Atlanta",
    metroLabel: "Atlanta",
    county: "Fulton County",
    fips: "13121",
    state: "GA",
    stateName: "Georgia",
    shortTitle: "Atlanta H-1B Wage Levels (Fulton Co.)",
    descriptionNote: "Atlanta (Fulton County, GA)",
  },
];

export const TOP_H1B_STATES = ["CA", "TX", "NY", "WA", "NJ", "IL"] as const;

export const FEATURED_SOC_CODES = [
  "15-1252",
  "15-2051",
  "15-1211",
  "17-2071",
  "17-2141",
  "13-1111",
] as const;

/** Real content/data release ISO dates for sitemap.xml lastmod (never new Date()). */
export const SITEMAP_LASTMOD = {
  home: "2026-12-31",
  employers: "2027-01-01",
  employersDirectory: "2027-01-01",
  employerProfiles: "2027-01-01",
  lotterySimulator: "2027-01-01",
  faq: "2026-12-31",
  wageRule2027: "2026-12-31",
  wageLevelsExplained: "2026-12-31",
  statesHub: "2026-12-31",
  statesDetail: "2026-12-31",
  socHub: "2026-12-31",
  socDetail: "2026-12-31",
  citiesDetail: "2026-12-31",
} as const;

/**
 * Curated common job-title aliases mapped to BLS SOC codes for human readability.
 * Only lists widely used industry equivalents without inventing unsupported titles.
 */
export const SOC_ROLE_ALIASES: Record<string, string> = {
  "15-1252": "Software Engineer, Backend Engineer, Full-Stack Developer, SDE, Systems Software Engineer, Platform Engineer",
  "15-1299": "IT Specialist, Solutions Architect, DevOps/SRE (some employers), Technical Lead, Computer Occupations",
  "15-2051": "Data Scientist, Machine Learning Engineer, Applied Scientist, Quantitative Data Scientist",
  "15-1211": "Systems Analyst, Business Systems Analyst, Technical Business Analyst, ERP Analyst",
  "15-1253": "QA Engineer, SDET, Quality Assurance Analyst, Test Automation Engineer",
  "11-3021": "Engineering Manager, IT Manager, Software Development Manager, Director of Engineering",
  "15-1251": "Programmer Analyst, Application Programmer, Software Programmer",
  "13-2011": "Staff Accountant, Senior Accountant, External/Internal Auditor, Tax Associate",
  "17-2141": "Mechanical Engineer, Thermal Engineer, Product Design Engineer, Manufacturing Mechanical Engineer",
  "15-2031": "Operations Research Analyst, Decision Scientist, Supply Chain Analytics Engineer",
  "17-2072": "Hardware Engineer, RF Engineer, Embedded Hardware Engineer, ASIC/FPGA Engineer",
  "13-2051": "Financial Analyst, Investment Analyst, FP&A Analyst, Equity Research Associate",
  "17-2112": "Industrial Engineer, Process Engineer, Manufacturing Engineer, Operations Engineer",
  "17-2071": "Electrical Engineer, Power Systems Engineer, Controls Engineer, Circuit Design Engineer",
  "13-1111": "Management Consultant, Strategy Analyst, Business Consultant, Operations Consultant",
  "17-2051": "Civil Engineer, Structural Engineer, Transportation Engineer, Geotechnical Engineer",
  "13-1161": "Marketing Analyst, Product Marketing Specialist, Growth Analyst, Market Research Analyst",
  "15-2041": "Statistician, Biostatistician, Statistical Analyst",
  "15-1242": "Database Administrator, DBA, Database Engineer",
  "19-1042": "Research Scientist, Clinical Research Scientist, Biomedical Scientist",
};

export interface JobTitleSocRow {
  title: string;
  soc: string;
  blsName: string;
  note: string;
}

export const JOB_TITLE_SOC_TABLE: JobTitleSocRow[] = [
  { title: "Software Engineer / SDE", soc: "15-1252", blsName: "Software Developers", note: "Most common H-1B tech code" },
  { title: "Machine Learning / AI Engineer", soc: "15-2051", blsName: "Data Scientists", note: "Some employers file 15-1252" },
  { title: "Product Manager (Technical)", soc: "15-1299", blsName: "Computer Occupations, All Other", note: "Often 15-1299.08 / 15-1299.09" },
  { title: "Data Analyst", soc: "15-2051", blsName: "Data Scientists", note: "Also seen under 15-2031 or 15-1211" },
  { title: "Business / Systems Analyst", soc: "15-1211", blsName: "Computer Systems Analysts", note: "Common for IT consulting & ERP" },
  { title: "DevOps / Site Reliability Engineer", soc: "15-1252", blsName: "Software Developers", note: "Check duties vs. 15-1244" },
  { title: "QA / SDET Engineer", soc: "15-1253", blsName: "Software QA Analysts & Testers", note: "Automated testing & QA roles" },
  { title: "Management / Strategy Consultant", soc: "13-1111", blsName: "Management Analysts", note: "Big 4, MBB & advisory firms" },
  { title: "Financial / FP&A Analyst", soc: "13-2051", blsName: "Financial & Investment Analysts", note: "Banking & corporate finance" },
  { title: "Mechanical Engineer", soc: "17-2141", blsName: "Mechanical Engineers", note: "Hardware, auto & manufacturing" },
];

export const PEER_STATES_BY_STATE: Record<string, string[]> = {
  CA: ["WA", "TX", "NY", "OR", "AZ", "NJ"],
  TX: ["CA", "FL", "GA", "CO", "NC", "VA"],
  NY: ["NJ", "MA", "CT", "PA", "CA", "IL"],
  WA: ["CA", "OR", "TX", "CO", "NY", "MA"],
  NJ: ["NY", "PA", "CT", "MD", "VA", "CA"],
  IL: ["MI", "IN", "WI", "OH", "MN", "TX"],
  MA: ["NY", "CT", "NH", "NJ", "CA", "WA"],
  FL: ["GA", "TX", "NC", "SC", "VA", "AL"],
  GA: ["NC", "FL", "TX", "TN", "SC", "AL"],
  NC: ["VA", "GA", "SC", "TX", "TN", "FL"],
  VA: ["MD", "DC", "NC", "PA", "NJ", "TX"],
  MD: ["VA", "DC", "PA", "DE", "NJ", "NC"],
  DC: ["VA", "MD", "PA", "NJ", "NY", "NC"],
  PA: ["NJ", "NY", "MD", "OH", "DE", "VA"],
  OH: ["MI", "IN", "PA", "KY", "IL", "NC"],
  MI: ["OH", "IL", "IN", "WI", "MN", "TX"],
  AZ: ["CA", "NV", "UT", "CO", "TX", "NM"],
  CO: ["UT", "TX", "AZ", "CA", "WA", "KS"],
  MN: ["WI", "IL", "IA", "MI", "TX", "CO"],
  UT: ["CO", "AZ", "ID", "NV", "CA", "WA"],
  TN: ["GA", "NC", "AL", "KY", "TX", "FL"],
  MO: ["IL", "KS", "IA", "AR", "TX", "OH"],
  IN: ["IL", "OH", "MI", "KY", "WI", "TX"],
  WI: ["IL", "MN", "MI", "IA", "IN", "OH"],
  OR: ["WA", "CA", "ID", "NV", "UT", "CO"],
  CT: ["NY", "MA", "NJ", "RI", "PA", "NH"],
};

export function getPeerStates(stateCode: string): string[] {
  return PEER_STATES_BY_STATE[stateCode] ?? ["CA", "TX", "NY", "WA", "NJ", "IL"].filter((s) => s !== stateCode).slice(0, 6);
}

export function getCitiesForState(stateCode: string): CityConfig[] {
  return TOP_CITIES.filter((c) => c.state === stateCode);
}
