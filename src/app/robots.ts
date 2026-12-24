import type { MetadataRoute } from "next";
import { absolute, IS_PUBLIC } from "@/lib/site";

export const dynamic = "force-dynamic";
/** Crawlers that collect texts to train models: the story is not theirs to take. */
const COLLECTORS = ["GPTBot", "ChatGPT-User", "CCBot", "ClaudeBot", "anthropic-ai", "Google-Extended", "Applebot-Extended", "Bytespider", "PerplexityBot", "meta-externalagent", "FacebookBot", "Amazonbot", "cohere-ai", "Diffbot", "ImagesiftBot", "Omgilibot", "Timpibot", "YouBot"];

export default function robots(): MetadataRoute.Robots {
  if (!IS_PUBLIC) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api"] }, { userAgent: COLLECTORS, disallow: "/" }],
    sitemap: absolute("/sitemap.xml"),
  };
}
