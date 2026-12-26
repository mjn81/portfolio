import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/seo"

export default function robots(): MetadataRoute.Robots {
  return {
    // Uploaded images live under /api/media/; search and share previews need them (the longer rule wins).
    // The CMS is blocked from crawling. Its pages also send noindex (next.config.mjs) for bots that fetch them anyway.
    rules: [{ userAgent: "*", allow: ["/", "/api/media/"], disallow: ["/admin", "/api/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
