import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const AI_BOT_USER_AGENTS = [
  // OpenAI
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  // Anthropic
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "Claude-Web",
  "anthropic-ai",
  // Perplexity
  "PerplexityBot",
  "Perplexity-User",
  // Google AI control tokens & non-search crawlers (Googlebot stays allowed)
  "Google-Extended",
  "GoogleOther",
  "GoogleOther-Image",
  "GoogleOther-Video",
  // Meta (facebookexternalhit stays allowed for link previews)
  "Meta-ExternalAgent",
  "Meta-ExternalFetcher",
  "Meta-WebIndexer",
  "FacebookBot",
  // Apple AI training control token (Applebot stays allowed)
  "Applebot-Extended",
  // Mistral
  "MistralBot",
  "MistralAI-User",
  "MistralAI-Training",
  // Cohere
  "cohere-ai",
  "cohere-training-data-crawler",
  // Major AI crawlers, datasets & assistant bots
  "AI2Bot",
  "Ai2Bot-Dolma",
  "Amazonbot",
  "Bytespider",
  "CCBot",
  "Diffbot",
  "DuckAssistBot",
  "FriendlyCrawler",
  "iaskspider/2.0",
  "ICC-Crawler",
  "ImagesiftBot",
  "img2dataset",
  "Kangaroo Bot",
  "omgili",
  "omgilibot",
  "PetalBot",
  "Timpibot",
  "VelenPublicWebCrawler",
  "Webzio-Extended",
  "YouBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: AI_BOT_USER_AGENTS,
        disallow: "/",
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/"],
      },
    ],
    sitemap: "https://www.wagelevelh1b.com/sitemap.xml",
    host: "https://www.wagelevelh1b.com",
  };
}
