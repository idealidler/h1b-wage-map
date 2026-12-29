import type { MetadataRoute } from "next";

export const dynamic = "force-static";

/**
 * AI training & bulk-dataset crawlers disallowed from indexing content for model training.
 * Live search/citation bots and user-triggered fetchers are explicitly allowed below.
 * Note: robots.txt is voluntary crawler guidance, NOT a security control;
 * manage enforcement independently in Cloudflare WAF / AI Crawl Control.
 */
const BLOCKED_AI_TRAINING_BOTS = [
  "GPTBot",
  "ClaudeBot",
  "Google-Extended",
  "Applebot-Extended",
  "Bytespider",
  "CCBot",
  "Ai2Bot-Dolma",
  "img2dataset",
  "MistralAI-Training",
  "cohere-training-data-crawler",
];

/** AI search / citation indexers and user-initiated retrieval agents (distinct from training). */
const ALLOWED_AI_SEARCH_AND_ASSISTANT_BOTS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
];

/** User-triggered fetcher handled separately from automated crawlers. */
const USER_TRIGGERED_FETCHERS = ["Perplexity-User"];

/** Conventional search engine crawlers explicitly preserved. */
const SEARCH_ENGINE_BOTS = ["Googlebot", "Bingbot", "Applebot"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: BLOCKED_AI_TRAINING_BOTS,
        disallow: "/",
      },
      {
        userAgent: ALLOWED_AI_SEARCH_AND_ASSISTANT_BOTS,
        allow: "/",
      },
      {
        userAgent: USER_TRIGGERED_FETCHERS,
        allow: "/",
      },
      {
        userAgent: SEARCH_ENGINE_BOTS,
        allow: "/",
      },
      {
        userAgent: "*",
        allow: "/",
      },
    ],
    sitemap: "https://www.wagelevelh1b.com/sitemap.xml",
  };
}
