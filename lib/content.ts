import { cache } from "react"
import config from "@payload-config"
import { getPayload, type Payload } from "payload"
import type { Media, Post, Project, Tag, User } from "@/cms/payload-types"
import { PROFILE } from "@/data/profile"
import { PROJECT_DETAILS } from "@/data/project-details"

/**
 * Read-only queries for the public pages, run on the server through Payload's
 * Local API. Each returns an empty result instead of throwing when the database
 * is unreachable or not configured, so that never takes the site (or a build) down.
 *
 * The Local API skips access control, so every query here filters for published
 * documents itself.
 */

async function query<T>(label: string, empty: T, run: (payload: Payload) => Promise<T>): Promise<T> {
  if (!process.env.DATABASE_URL) return empty
  try {
    return await run(await getPayload({ config }))
  } catch (error) {
    console.error(`${label}:`, error instanceof Error ? error.message : error)
    return empty
  }
}

const published = { _status: { equals: "published" as const } }

/**
 * The public path of an uploaded file. Payload prefixes the configured server URL;
 * the site keeps it relative so images are same-origin on every host.
 */
function mediaUrl(media: number | Media | null | undefined, size?: "thumb" | "card"): string | null {
  if (!media || typeof media !== "object") return null
  const url = (size && media.sizes?.[size]?.url) || media.url
  return url ? url.replace(/^https?:\/\/[^/]+(?=\/api\/media\/)/, "") : null
}

const mediaAlt = (media: number | Media | null | undefined) => (media && typeof media === "object" ? media.alt || null : null)

export interface PostSummary {
  id: string
  slug: string
  title: string
  excerpt: string | null
  published_at: string | null
  read_time: string | null
  tags: string[]
  /** The cover for lists: a small (480w) and a larger (1200w) rendition, same image. */
  cover_thumb?: string | null
  cover_card?: string | null
  cover_alt?: string | null
}

export interface PostDetail extends PostSummary {
  content: string
  image: string | null
  image_alt_text: string | null
  meta_title: string | null
  meta_description: string | null
  og_image_url: string | null
  og_title: string | null
  og_description: string | null
  seo_keywords: string | null
  seo_canonical_url: string | null
  updated_at: string | null
  author: { name: string | null; avatar: string | null; role: string | null } | null
}

export interface ProjectSummary {
  id: string
  slug: string
  title: string
  /** The short name the site shows (falls back to the title). */
  name: string
  description: string
  image_url: string | null
  image_alt_text: string | null
  tags: string[]
  demo_link: string | null
  github_link: string | null
  featured: boolean
  /** Search and share fields from the CMS (SEO tab). */
  meta_title: string | null
  meta_description: string | null
  og_image_url: string | null
  updated_at: string | null
}

const toTagNames = (tags: (number | Tag)[] | null | undefined): string[] =>
  (tags ?? []).map((t) => (typeof t === "object" ? t.name : "")).filter(Boolean)

const summarySelect = { slug: true, title: true, excerpt: true, publishedAt: true, readTime: true, tags: true, cover: true, updatedAt: true } as const

function toSummary(doc: Pick<Post, "id" | "slug" | "title" | "excerpt" | "publishedAt" | "readTime" | "tags"> & Partial<Pick<Post, "cover">>): PostSummary {
  return {
    id: String(doc.id),
    slug: doc.slug,
    title: doc.title,
    excerpt: doc.excerpt || null,
    published_at: doc.publishedAt ?? null,
    read_time: doc.readTime || null,
    tags: toTagNames(doc.tags),
    cover_thumb: mediaUrl(doc.cover, "thumb"),
    cover_card: mediaUrl(doc.cover, "card"),
    cover_alt: mediaAlt(doc.cover),
  }
}

async function findPosts(label: string, limit: number) {
  return query(label, [], async (payload) => {
    const { docs } = await payload.find({
      collection: "posts",
      where: published,
      sort: "-publishedAt",
      limit,
      depth: 1,
      select: summarySelect,
    })
    return docs as Post[]
  })
}

export async function getPublishedPosts(limit = 50): Promise<PostSummary[]> {
  return (await findPosts("getPublishedPosts", limit)).map(toSummary)
}

/** Slugs and dates of every published post, for the sitemap and the feed. */
export async function getPostsForIndex(): Promise<(PostSummary & { updated_at: string | null })[]> {
  return (await findPosts("getPostsForIndex", 1000)).map((doc) => ({ ...toSummary(doc), updated_at: doc.updatedAt ?? null }))
}

/**
 * Posts written before the owner had a CMS account have no author. They are the
 * owner's; the avatar is the one the importer stored under the owner's name.
 */
async function ownerByline(payload: Payload) {
  const { docs } = await payload.find({
    collection: "media",
    where: { and: [{ alt: { equals: PROFILE.name } }, { legacyUrl: { exists: true } }] },
    limit: 1,
    depth: 0,
  })
  return { name: PROFILE.name as string, avatar: mediaUrl(docs[0], "thumb"), role: null }
}

async function byline(payload: Payload, author: number | User | null | undefined): Promise<PostDetail["author"]> {
  if (!author || typeof author !== "object") return ownerByline(payload)
  return { name: author.name || null, avatar: mediaUrl(author.avatar, "thumb"), role: author.role ?? null }
}

export const getPostBySlug = cache(async (slug: string): Promise<PostDetail | null> =>
  query("getPostBySlug", null, async (payload) => {
    const { docs } = await payload.find({
      collection: "posts",
      where: { and: [{ slug: { equals: slug } }, published] },
      limit: 1,
      depth: 2,
    })
    const doc = docs[0]
    if (!doc) return null
    const ogImage = mediaUrl(doc.meta?.image)
    return {
      ...toSummary(doc),
      content: doc.content ?? "",
      image: mediaUrl(doc.cover),
      image_alt_text: mediaAlt(doc.cover),
      meta_title: doc.meta?.title || null,
      meta_description: doc.meta?.description || null,
      og_image_url: ogImage,
      og_title: null,
      og_description: null,
      seo_keywords: doc.keywords || null,
      seo_canonical_url: doc.canonicalUrl || null,
      updated_at: doc.updatedAt ?? null,
      author: await byline(payload, doc.author),
    }
  }),
)

function toProject(p: Project): ProjectSummary {
  const detail = PROJECT_DETAILS[p.slug]
  return {
    id: String(p.id),
    slug: p.slug,
    title: p.title,
    name: detail?.name ?? p.title,
    description: p.description ?? "",
    image_url: detail?.cover ?? mediaUrl(p.image),
    image_alt_text: mediaAlt(p.image),
    tags: p.tags ?? [],
    demo_link: p.demoLink || null,
    github_link: p.githubLink || null,
    featured: Boolean(p.featured),
    meta_title: p.meta?.title || null,
    meta_description: p.meta?.description || null,
    og_image_url: mediaUrl(p.meta?.image),
    updated_at: p.updatedAt ?? null,
  }
}

async function loadPublishedProjects(): Promise<ProjectSummary[]> {
  return query("getPublishedProjects", [], async (payload) => {
    const { docs } = await payload.find({ collection: "projects", where: published, sort: "-sortOrder", limit: 200, depth: 1 })
    // The site's own order first (project-details.ts), then the database's.
    return docs.map(toProject).sort((a, b) => (PROJECT_DETAILS[a.slug]?.order ?? 99) - (PROJECT_DETAILS[b.slug]?.order ?? 99))
  })
}

/** Published projects, newest first; read once per request. */
export const getPublishedProjects = cache(loadPublishedProjects)

/** One published project, looked up from the same list the home page shows. */
export const getProjectBySlug = cache(async (slug: string): Promise<ProjectSummary | null> => {
  const all = await getPublishedProjects()
  return all.find((p) => p.slug === slug) ?? null
})

/** The CV set in the CMS (Settings > Site settings), or undefined when none is uploaded. */
export const getResumeUrl = cache(async (): Promise<string | undefined> =>
  query("getResumeUrl", undefined, async (payload) => {
    const settings = await payload.findGlobal({ slug: "site-settings", depth: 1 })
    return mediaUrl(settings.resume) ?? undefined
  }),
)

export function formatDate(value: string | null, style: "short" | "long" = "short") {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString("en-US", style === "long" ? { year: "numeric", month: "long", day: "numeric" } : { year: "numeric", month: "short", day: "numeric" })
}
