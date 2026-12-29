import type { Metadata } from "next";

export const SITE_URL = "https://www.wagelevelh1b.com";
export const SITE_NAME = "WageMap";
export const TITLE_SUFFIX = " | WageMap";
export const DEFAULT_OG_IMAGE = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  alt: "H-1B Wage Level Checker and County Map Preview",
};

export interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  absoluteTitle?: boolean;
  type?: "website" | "article";
}

export function buildPageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
  type = "website",
}: PageMetadataInput): Metadata {
  const normalizedPath = path === "/" ? "/" : path.startsWith("/") ? path : `/${path}`;
  const fullTitle = absoluteTitle ? title : `${title}${TITLE_SUFFIX}`;
  const canonicalUrl = normalizedPath === "/" ? SITE_URL : `${SITE_URL}${normalizedPath}`;

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: normalizedPath,
    },
    openGraph: {
      title: fullTitle,
      description,
      url: canonicalUrl,
      siteName: SITE_NAME,
      locale: "en_US",
      type,
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [DEFAULT_OG_IMAGE.url],
    },
  };
}

export const STATE_TITLE_OVERRIDES: Record<string, string> = {
  WA: "Washington & Seattle H-1B Wage Levels",
  IL: "Illinois & Chicago H-1B Wage Levels",
};

export const STATE_TOP_CITIES: Partial<Record<string, string>> = {
  CA: "Santa Clara, SF, Alameda, San Diego & LA",
  TX: "Austin, Dallas, Houston & Collin",
  NY: "NYC, Manhattan, Brooklyn & Albany",
  WA: "Seattle (King), Bellevue & Redmond",
  NJ: "Middlesex, Hudson, Bergen & Mercer",
  IL: "Chicago (Cook), DuPage & Lake",
  FL: "Miami-Dade, Hillsborough & Orange",
  NC: "Wake (Raleigh), Mecklenburg & Durham",
  MA: "Boston (Suffolk), Middlesex & Norfolk",
  GA: "Atlanta (Fulton), Gwinnett & Cobb",
  VA: "Fairfax, Loudoun & Arlington",
  OH: "Franklin (Columbus), Cuyahoga & Hamilton",
  MI: "Oakland, Wayne & Washtenaw",
  PA: "Philadelphia, Montgomery & Allegheny",
  AZ: "Maricopa (Phoenix) & Pima",
  CO: "Denver, Arapahoe & Boulder",
};

export const SHORT_SOC_TITLES: Record<string, string> = {
  "11-3021": "IT & Systems Managers",
  "11-3071": "Distribution Managers",
  "11-9041": "Engineering Managers",
  "13-1161": "Market Research Analysts",
  "13-2051": "Financial Analysts",
  "13-2099": "Financial Specialists",
  "15-1221": "CS Research Scientists",
  "15-1244": "Network & Systems Admins",
  "15-1253": "Software QA Analysts",
  "15-1255": "Web & UI Designers",
  "17-1011": "Architects",
  "17-2072": "Electronics Engineers",
  "19-1029": "Biological Scientists",
  "19-1042": "Medical Scientists",
  "25-1071": "Health Specialties Teachers",
  "25-2021": "Elementary Teachers",
  "25-2031": "Secondary School Teachers",
  "29-2011": "Clinical Lab Technologists",
};

export function getShortSocTitle(soc: string, blsTitle: string): string {
  return SHORT_SOC_TITLES[soc] ?? blsTitle;
}

export function buildStateMeta(code: string, stateName: string): { title: string; description: string } {
  const title = STATE_TITLE_OVERRIDES[code] ?? `${stateName} H-1B Wage Levels by County`;
  const cities = STATE_TOP_CITIES[code];
  const description = cities
    ? `${stateName} H-1B Level 1–4 wage ranges by county (${cities}). Official 2026–27 DOL OFLC thresholds for top SOC roles.`
    : `See ${stateName} H-1B Level 1–4 prevailing wage ranges across counties. Official 2026–27 DOL OFLC data for top sponsored SOC roles.`;
  return { title, description };
}

export function buildSocMeta(soc: string, blsTitle: string): { title: string; description: string } {
  const shortTitle = getShortSocTitle(soc, blsTitle);
  const title = `${soc} ${shortTitle} H-1B Wages`;
  const description = `SOC ${soc}.00 (${shortTitle}) H-1B Level 1–4 wage ranges by state & top counties. Active 2026–27 DOL OFLC data + Est. Feb 2027 medians.`;
  return { title, description };
}
