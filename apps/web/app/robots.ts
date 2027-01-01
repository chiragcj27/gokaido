import type { MetadataRoute } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

// Account, cart and checkout pages aren't listed: they carry a noindex tag,
// which Google can only see if it may open them. Search is blocked outright,
// since there's no end of search URLs and a new query can cost an OpenAI call.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/search" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
