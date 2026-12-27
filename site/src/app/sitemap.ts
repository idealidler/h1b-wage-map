import { MetadataRoute } from "next";
import { ALL_STATE_CODES, TOP_SOCS } from "@/lib/seoData";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://www.wagelevelh1b.com";
  const lastModified = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/employers`, lastModified, changeFrequency: "monthly", priority: 0.9 },
    { url: `${baseUrl}/wage-rule-2027`, lastModified, changeFrequency: "monthly", priority: 0.9 },
    { url: `${baseUrl}/faq`, lastModified, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/states`, lastModified, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/soc`, lastModified, changeFrequency: "monthly", priority: 0.8 },
  ];

  const stateRoutes: MetadataRoute.Sitemap = ALL_STATE_CODES.map((code) => ({
    url: `${baseUrl}/states/${code.toLowerCase()}`,
    lastModified,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const socRoutes: MetadataRoute.Sitemap = TOP_SOCS.map((item) => ({
    url: `${baseUrl}/soc/${item.soc}`,
    lastModified,
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  return [...staticRoutes, ...stateRoutes, ...socRoutes];
}
