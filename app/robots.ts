import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/seo"

export default function robots(): MetadataRoute.Robots {
  return {
    // Uploaded images live under /api/media/; search and share previews need them (the longer rule wins).
    // /admin is not blocked here on purpose: it answers with a noindex header and tag, which crawlers
    // only see if they may fetch it (a blocked URL can still be listed from links).
    rules: [{ userAgent: "*", allow: ["/", "/api/media/"], disallow: ["/api/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
