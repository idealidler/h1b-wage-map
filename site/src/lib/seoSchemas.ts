import { SITE_NAME, SITE_URL } from "./seoMetadata.ts";

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.path === "/" ? SITE_URL : `${SITE_URL}${item.path}`,
    })),
  };
}

export interface DatasetJsonLdInput {
  name: string;
  description: string;
  path: string;
  temporalCoverage?: string;
  spatialCoverage?: string;
}

export function buildDatasetJsonLd({
  name,
  description,
  path,
  temporalCoverage = "2026-07-01/2027-06-30",
  spatialCoverage = "United States",
}: DatasetJsonLdInput) {
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name,
    description,
    url: path === "/" ? SITE_URL : `${SITE_URL}${path}`,
    creator: {
      "@type": "Organization",
      name: "U.S. Department of Labor, Office of Foreign Labor Certification (OFLC)",
      url: "https://flag.dol.gov/wage-data/wage-search",
    },
    provider: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
    isAccessibleForFree: true,
    temporalCoverage,
    spatialCoverage,
    license: "https://www.usa.gov/government-copyright",
  };
}

export interface TechArticleJsonLdInput {
  headline: string;
  description: string;
  path: string;
  datePublished: string;
  dateModified: string;
}

export function buildTechArticleJsonLd({
  headline,
  description,
  path,
  datePublished,
  dateModified,
}: TechArticleJsonLdInput) {
  const url = `${SITE_URL}${path}`;
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline,
    description,
    url,
    mainEntityOfPage: url,
    datePublished,
    dateModified,
    author: {
      "@type": "Person",
      name: "Akshay Jain",
      url: "https://www.linkedin.com/in/akshayjain128/",
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
  };
}

export function buildCollectionPageJsonLd({
  name,
  description,
  path,
}: {
  name: string;
  description: string;
  path: string;
}) {
  const url = path === "/" ? SITE_URL : `${SITE_URL}${path}`;
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url,
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
    },
  };
}

export function buildHomepageSoftwareAppJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "H-1B Wage Levels & Map: Checker + 2026–27 OFLC Data",
    url: SITE_URL,
    screenshot: `${SITE_URL}/og-image.png`,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    description:
      "Check US H-1B Level 1–4 prevailing wage thresholds across counties using official Department of Labor OFLC data (July 2026 – June 2027), Est. Feb 2027 projections, and employer LCA filings.",
    author: {
      "@type": "Person",
      name: "Akshay Jain",
      url: "https://www.linkedin.com/in/akshayjain128/",
    },
  };
}
