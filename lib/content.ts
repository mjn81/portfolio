import { cache } from "react"
import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { PROJECT_DETAILS } from "@/data/project-details"

/**
 * Read-only queries for the public pages, run on the server. Each returns an
 * empty result instead of throwing when Supabase is unreachable or not
 * configured, so a missing env var never takes the site down.
 */

let client: SupabaseClient | null | undefined

function db(): SupabaseClient | null {
  if (client !== undefined) return client
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  client = url && key ? createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } }) : null
  return client
}

export interface PostSummary {
  id: string
  slug: string
  title: string
  excerpt: string | null
  published_at: string | null
  read_time: string | null
  tags: string[]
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
}

const toTagNames = (postTags: any): string[] =>
  Array.isArray(postTags) ? postTags.map((pt: any) => pt?.tags?.name).filter(Boolean) : []

function toSummary(row: any): PostSummary {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt ?? null,
    published_at: row.published_at ?? null,
    read_time: row.read_time ?? null,
    tags: toTagNames(row.post_tags),
  }
}

export async function getPublishedPosts(limit = 50): Promise<PostSummary[]> {
  const sb = db()
  if (!sb) return []
  const { data, error } = await sb
    .from("posts")
    .select("id, slug, title, excerpt, published_at, read_time, post_tags ( tags ( name ) )")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(limit)
  if (error) {
    console.error("getPublishedPosts:", error.message)
    return []
  }
  return (data ?? []).map(toSummary)
}

/** Slugs and dates of every published post, for the sitemap and the feed. */
export async function getPostsForIndex(): Promise<(PostSummary & { updated_at: string | null })[]> {
  const sb = db()
  if (!sb) return []
  // "*" so a missing updated_at column cannot fail the query.
  const { data, error } = await sb
    .from("posts")
    .select("*, post_tags ( tags ( name ) )")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(1000)
  if (error) {
    console.error("getPostsForIndex:", error.message)
    return []
  }
  return (data ?? []).map((row: any) => ({ ...toSummary(row), updated_at: row.updated_at ?? null }))
}

export const getPostBySlug = cache(async (slug: string): Promise<PostDetail | null> => {
  const sb = db()
  if (!sb) return null
  const { data, error } = await sb
    .from("posts")
    .select("*, author:users ( name, avatar, role ), post_tags ( tags ( name ) )")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle()
  if (error) {
    console.error("getPostBySlug:", error.message)
    return null
  }
  if (!data) return null
  return {
    ...toSummary(data),
    content: data.content ?? "",
    image: data.image ?? null,
    image_alt_text: data.image_alt_text ?? null,
    meta_title: data.meta_title ?? null,
    meta_description: data.meta_description ?? null,
    og_image_url: data.og_image_url ?? null,
    og_title: data.og_title ?? null,
    og_description: data.og_description ?? null,
    seo_keywords: data.seo_keywords ?? null,
    seo_canonical_url: data.seo_canonical_url ?? null,
    updated_at: data.updated_at ?? null,
    author: data.author ?? null,
  }
})

/**
 * Local previews without database keys can read projects from a deployed
 * copy of the site instead: set LOCAL_CONTENT_FROM (e.g. in .claude/launch.json).
 * Ignored on Vercel.
 */
async function projectsFromDeployedSite(): Promise<any[]> {
  const origin = process.env.LOCAL_CONTENT_FROM
  if (!origin) return []
  try {
    const res = await fetch(`${origin}/api/projects`, { cache: "no-store" })
    if (!res.ok) return []
    const rows: any[] = await res.json()
    return rows
      .filter((p) => p.status === "published")
      .sort((a, b) => (b.sort_order ?? -Infinity) - (a.sort_order ?? -Infinity))
  } catch {
    return []
  }
}

async function loadPublishedProjects(): Promise<ProjectSummary[]> {
  const sb = db()
  let data: any[] | null = null
  if (process.env.LOCAL_CONTENT_FROM && !process.env.VERCEL) {
    data = await projectsFromDeployedSite()
  } else if (!sb) {
    return []
  } else {
    const res = await sb
      .from("projects")
      .select("*")
      .eq("status", "published")
      .order("sort_order", { ascending: false, nullsFirst: false })
    if (res.error) {
      console.error("getPublishedProjects:", res.error.message)
      return []
    }
    data = res.data
  }
  const rows = (data ?? []).map((p: any) => {
    const slug = p.slug ?? p.id
    const detail = PROJECT_DETAILS[slug]
    return { p, slug, detail }
  })
  // The site's own order first (project-details.ts), then the database's.
  rows.sort((a, b) => (a.detail?.order ?? 99) - (b.detail?.order ?? 99))
  return rows.map(({ p, slug, detail }) => ({
    id: p.id,
    slug,
    title: p.title,
    name: detail?.name ?? p.title,
    description: p.description ?? "",
    image_url: detail?.cover ?? p.image_url ?? null,
    image_alt_text: p.image_alt_text ?? null,
    tags: typeof p.tags === "string" ? p.tags.split(",").map((t: string) => t.trim()).filter(Boolean) : Array.isArray(p.tags) ? p.tags : [],
    demo_link: p.demo_link ?? null,
    github_link: p.github_link ?? null,
    featured: Boolean(p.featured),
  }))
}

/** Published projects, newest first; read once per request. */
export const getPublishedProjects = cache(loadPublishedProjects)

/** One published project, looked up from the same list the home page shows. */
export const getProjectBySlug = cache(async (slug: string): Promise<ProjectSummary | null> => {
  const all = await getPublishedProjects()
  return all.find((p) => p.slug === slug) ?? null
})

export function formatDate(value: string | null, style: "short" | "long" = "short") {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString("en-US", style === "long" ? { year: "numeric", month: "long", day: "numeric" } : { year: "numeric", month: "short", day: "numeric" })
}
