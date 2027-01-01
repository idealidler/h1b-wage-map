import { MetadataRoute } from "next";
import { ALL_STATE_CODES, TOP_SOCS } from "@/lib/seoData";
import { SITEMAP_LASTMOD, TOP_CITIES } from "@/lib/seoContent";
import { getEmployerIndex } from "@/lib/employers";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://www.wagelevelh1b.com";

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: SITEMAP_LASTMOD.home, changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/lottery-odds-simulator`, lastModified: SITEMAP_LASTMOD.lotterySimulator, changeFrequency: "monthly", priority: 0.9 },
    { url: `${baseUrl}/wage-levels-explained`, lastModified: SITEMAP_LASTMOD.wageLevelsExplained, changeFrequency: "monthly", priority: 0.9 },
    { url: `${baseUrl}/wage-rule-2027`, lastModified: SITEMAP_LASTMOD.wageRule2027, changeFrequency: "monthly", priority: 0.9 },
    { url: `${baseUrl}/employers`, lastModified: SITEMAP_LASTMOD.employers, changeFrequency: "monthly", priority: 0.9 },
    { url: `${baseUrl}/employers/directory`, lastModified: SITEMAP_LASTMOD.employersDirectory, changeFrequency: "monthly", priority: 0.85 },
    { url: `${baseUrl}/faq`, lastModified: SITEMAP_LASTMOD.faq, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/states`, lastModified: SITEMAP_LASTMOD.statesHub, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/soc`, lastModified: SITEMAP_LASTMOD.socHub, changeFrequency: "monthly", priority: 0.8 },
  ];

  const cityRoutes: MetadataRoute.Sitemap = TOP_CITIES.map((city) => ({
    url: `${baseUrl}/cities/${city.slug}`,
    lastModified: SITEMAP_LASTMOD.citiesDetail,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const stateRoutes: MetadataRoute.Sitemap = ALL_STATE_CODES.map((code) => ({
    url: `${baseUrl}/states/${code.toLowerCase()}`,
    lastModified: SITEMAP_LASTMOD.statesDetail,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const socRoutes: MetadataRoute.Sitemap = TOP_SOCS.map((item) => ({
    url: `${baseUrl}/soc/${item.soc}`,
    lastModified: SITEMAP_LASTMOD.socDetail,
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  const employerProfileRoutes: MetadataRoute.Sitemap = getEmployerIndex().map((entry) => ({
    url: `${baseUrl}/employers/${entry.slug}`,
    lastModified: SITEMAP_LASTMOD.employerProfiles,
    changeFrequency: "monthly",
    priority: entry.rank <= 100 ? 0.8 : 0.7,
  }));

  return [...staticRoutes, ...cityRoutes, ...stateRoutes, ...socRoutes, ...employerProfileRoutes];
}
