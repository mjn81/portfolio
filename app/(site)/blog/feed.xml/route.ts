import { getPostsForIndex } from "@/lib/content"
import { BLOG_DESCRIPTION, BLOG_TITLE, SITE_NAME, SITE_URL } from "@/lib/seo"

export const revalidate = 3600

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;")

/** RSS 2.0 feed of published posts, linked from every page's <head>. */
export async function GET() {
  const posts = await getPostsForIndex()
  const items = posts
    .map((p) => {
      const url = `${SITE_URL}/blog/${p.slug}`
      return `    <item>
      <title>${escape(p.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      ${p.published_at ? `<pubDate>${new Date(p.published_at).toUTCString()}</pubDate>` : ""}
      ${p.excerpt ? `<description>${escape(p.excerpt)}</description>` : ""}
      ${p.tags.map((t) => `<category>${escape(t)}</category>`).join("")}
    </item>`
    })
    .join("\n")

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escape(`${BLOG_TITLE} | ${SITE_NAME}`)}</title>
    <link>${SITE_URL}/blog</link>
    <description>${escape(BLOG_DESCRIPTION)}</description>
    <language>en</language>
    <atom:link href="${SITE_URL}/blog/feed.xml" rel="self" type="application/rss+xml"/>
${posts[0]?.published_at ? `    <lastBuildDate>${new Date(posts[0].updated_at || posts[0].published_at).toUTCString()}</lastBuildDate>\n` : ""}${items}
  </channel>
</rss>`

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  })
}
