import { ACADEMIC, EXPERIENCE, PROFILE } from "@/data/profile"
import type { PostDetail, PostSummary } from "@/lib/content"

/** Absolute origin used in canonical URLs, the sitemap, the feed and structured data. */
export const SITE_URL = (process.env.NEXT_PUBLIC_BASE_URL || "https://mnajafi.com").replace(/\/$/, "")

export const SITE_NAME = PROFILE.name
export const SITE_DESCRIPTION =
  "Mohammad Javad Najafi, full-stack software and AI engineer. Go and Node.js backends, React frontends, native apps, and the AI inside them."
export const BLOG_TITLE = "Writing on backend systems and AI in production"
export const BLOG_DESCRIPTION =
  "Notes on backend systems, AI in production, and the work in between, by Mohammad Javad Najafi."
export const OG_IMAGE = "/opengraph-image.jpeg"

export const absolute = (path: string) => (/^https?:\/\//.test(path) ? path : `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`)

const PERSON_ID = `${SITE_URL}/#person`
const WEBSITE_ID = `${SITE_URL}/#website`
const BLOG_ID = `${SITE_URL}/blog#blog`

/** The author, referenced by @id from every other node. */
export function personJsonLd() {
  const current = EXPERIENCE[0]
  const masters = ACADEMIC.find((a) => a.title.startsWith("M.Sc."))
  const bachelors = ACADEMIC.find((a) => a.title.startsWith("B.Sc."))
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: PROFILE.name,
    url: `${SITE_URL}/`,
    image: absolute(OG_IMAGE),
    jobTitle: "Full-Stack Software and AI Engineer",
    description: PROFILE.intro,
    address: { "@type": "PostalAddress", addressLocality: "Tehran", addressCountry: "IR" },
    sameAs: [PROFILE.github, PROFILE.linkedin],
    worksFor: current ? { "@type": "Organization", name: current.company, url: current.url } : undefined,
    alumniOf: [masters, bachelors]
      .filter(Boolean)
      .map((a) => ({ "@type": "CollegeOrUniversity", name: a!.place })),
    knowsAbout: [
      "Software engineering",
      "Artificial intelligence",
      "Machine learning",
      "Retrieval-augmented generation",
      "Go",
      "Node.js",
      "React",
      "Next.js",
      "TypeScript",
      "Kotlin",
      "PostgreSQL",
      "WebRTC",
      "Distributed systems",
    ],
  }
}

export function websiteJsonLd() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: `${SITE_URL}/`,
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    inLanguage: "en",
    publisher: { "@id": PERSON_ID },
    author: { "@id": PERSON_ID },
  }
}

export function homeJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      personJsonLd(),
      websiteJsonLd(),
      {
        "@type": "ProfilePage",
        "@id": `${SITE_URL}/#profile`,
        url: `${SITE_URL}/`,
        name: `${PROFILE.name} | Full-Stack Software & AI Engineer`,
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: { "@id": PERSON_ID },
        inLanguage: "en",
      },
    ],
  }
}

const breadcrumbs = (items: { name: string; path: string }[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: absolute(item.path) })),
})

export function blogJsonLd(posts: PostSummary[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Blog",
        "@id": BLOG_ID,
        url: `${SITE_URL}/blog`,
        name: BLOG_TITLE,
        description: BLOG_DESCRIPTION,
        inLanguage: "en",
        isPartOf: { "@id": WEBSITE_ID },
        author: { "@id": PERSON_ID },
        publisher: { "@id": PERSON_ID },
        blogPost: posts.map((p) => ({
          "@type": "BlogPosting",
          headline: p.title,
          url: absolute(`/blog/${p.slug}`),
          datePublished: p.published_at || undefined,
          description: p.excerpt || undefined,
          author: { "@id": PERSON_ID },
        })),
      },
      breadcrumbs([
        { name: "Home", path: "/" },
        { name: "Writing", path: "/blog" },
      ]),
      personJsonLd(),
      websiteJsonLd(),
    ],
  }
}

/** Plain text of a post body (markdown or HTML), for descriptions and word counts. */
export function plainText(content: string) {
  return content
    .replace(/<[^>]+>/g, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~|-]+/g, " ")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
}

/** First sentences of the post, cut on a word boundary, for when no excerpt was written. */
export function summarize(content: string, max = 158) {
  const text = plainText(content)
  if (text.length <= max) return text
  return `${text.slice(0, text.lastIndexOf(" ", max - 1)).replace(/[,.;:]$/, "")}…`
}

export function postDescription(post: PostDetail) {
  return post.meta_description || post.excerpt || summarize(post.content) || BLOG_DESCRIPTION
}

export function postJsonLd(post: PostDetail) {
  const url = absolute(`/blog/${post.slug}`)
  const image = post.og_image_url || post.image
  const words = plainText(post.content).split(" ").filter(Boolean).length
  const author =
    post.author?.name && post.author.name !== PROFILE.name
      ? { "@type": "Person", name: post.author.name }
      : { "@id": PERSON_ID }
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        url,
        headline: post.title.slice(0, 110),
        description: postDescription(post),
        image: image ? [absolute(image)] : [absolute(OG_IMAGE)],
        datePublished: post.published_at || undefined,
        dateModified: post.updated_at || post.published_at || undefined,
        author,
        publisher: { "@id": PERSON_ID },
        isPartOf: { "@id": BLOG_ID },
        keywords: post.seo_keywords || post.tags.join(", ") || undefined,
        articleSection: post.tags[0],
        wordCount: words || undefined,
        inLanguage: "en",
      },
      breadcrumbs([
        { name: "Home", path: "/" },
        { name: "Writing", path: "/blog" },
        { name: post.title, path: `/blog/${post.slug}` },
      ]),
      personJsonLd(),
    ],
  }
}
