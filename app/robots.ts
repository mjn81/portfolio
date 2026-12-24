import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/seo"

export default function robots(): MetadataRoute.Robots {
  return {
    // Uploaded images live under /api/media/; search and share previews need them (the longer rule wins).
    rules: [{ userAgent: "*", allow: ["/", "/api/media/"], disallow: ["/admin", "/api/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
