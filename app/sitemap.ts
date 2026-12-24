import type { MetadataRoute } from "next"
import { getPostsForIndex, getPublishedProjects } from "@/lib/content"
import { SITE_URL } from "@/lib/seo"

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, projects] = await Promise.all([getPostsForIndex(), getPublishedProjects()])
  const newest = posts[0]?.updated_at || posts[0]?.published_at
  return [
    { url: `${SITE_URL}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/contact`, changeFrequency: "yearly", priority: 0.5 },
    {
      url: `${SITE_URL}/blog`,
      lastModified: newest ? new Date(newest) : undefined,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...projects.map((p) => ({
      url: `${SITE_URL}/projects/${p.slug}`,
      lastModified: p.updated_at ? new Date(p.updated_at) : undefined,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...posts.map((p) => ({
      url: `${SITE_URL}/blog/${p.slug}`,
      lastModified: p.updated_at || p.published_at ? new Date((p.updated_at || p.published_at)!) : undefined,
      changeFrequency: "yearly" as const,
      priority: 0.7,
    })),
  ]
}
