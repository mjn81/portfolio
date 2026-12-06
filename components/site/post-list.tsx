"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { Corners } from "@/components/site/frame"
import type { PostSummary } from "@/lib/content"

const PAGE = 12

function shortDate(value: string | null) {
  if (!value) return ""
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

/** A small trace drawing for the featured post: spans of different lengths, one in the accent. */
function TraceArt() {
  const spans = [
    { w: "100%", ml: "0%", tone: "bg-foreground/85" },
    { w: "62%", ml: "6%", tone: "bg-muted-foreground/60" },
    { w: "30%", ml: "14%", tone: "bg-primary" },
    { w: "40%", ml: "46%", tone: "bg-muted-foreground/60" },
    { w: "18%", ml: "70%", tone: "bg-muted-foreground/40" },
  ]
  return (
    <div aria-hidden className="flex aspect-[16/10] flex-col justify-center gap-2.5 rounded-md border bg-background p-6">
      {spans.map((s, i) => (
        <div key={i} className={`h-2.5 rounded-sm ${s.tone}`} style={{ width: s.w, marginLeft: s.ml }} />
      ))}
    </div>
  )
}

export default function PostList({ posts }: { posts: PostSummary[] }) {
  const [tag, setTag] = useState<string>("All")
  const [query, setQuery] = useState("")
  const [shown, setShown] = useState(PAGE)

  const tags = useMemo(() => {
    const counts = new Map<string, number>()
    posts.forEach((p) => p.tags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)))
    return ["All", ...Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).map(([t]) => t)]
  }, [posts])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return posts.filter(
      (p) =>
        (tag === "All" || p.tags.includes(tag)) &&
        (!q || p.title.toLowerCase().includes(q) || (p.excerpt ?? "").toLowerCase().includes(q)),
    )
  }, [posts, tag, query])

  const isDefaultView = tag === "All" && !query.trim()
  const featured = isDefaultView ? filtered[0] : undefined
  const list = (featured ? filtered.slice(1) : filtered).slice(0, shown)
  const remaining = (featured ? filtered.length - 1 : filtered.length) - list.length

  const byYear = useMemo(() => {
    const groups = new Map<string, PostSummary[]>()
    list.forEach((p) => {
      const year = p.published_at ? String(new Date(p.published_at).getFullYear()) : "Undated"
      groups.set(year, [...(groups.get(year) ?? []), p])
    })
    return Array.from(groups.entries())
  }, [list])

  return (
    <>
      {posts.length > 0 && (
      <div className="flex flex-wrap items-center justify-between gap-4 border-b px-5 py-4 sm:px-8">
        <div role="group" aria-label="Filter by topic" className="flex flex-wrap gap-1.5">
          {tags.map((t) => {
            const on = t === tag
            return (
              <button
                key={t}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setTag(t)
                  setShown(PAGE)
                }}
                className={`h-8 rounded-full border px-3 text-[13px] transition-colors ${
                  on ? "border-foreground bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t}
              </button>
            )
          })}
        </div>
        <label className="flex h-9 min-w-[220px] items-center gap-2 rounded-md border px-3 text-sm text-muted-foreground focus-within:border-foreground">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <span className="sr-only">Search posts</span>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setShown(PAGE)
            }}
            placeholder="Search posts"
            className="w-full bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
          />
        </label>
      </div>
      )}

      {featured && (
        <Link href={`/blog/${featured.slug}`} className="group grid items-center gap-10 border-b px-5 py-10 transition-colors hover:bg-background sm:px-8 md:grid-cols-2">
          <div>
            <div className="flex gap-4 font-mono text-[13px] text-muted-foreground">
              <span>{featured.published_at ? new Date(featured.published_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : ""}</span>
              {featured.read_time ? <span>{featured.read_time}</span> : null}
            </div>
            <h2 className="mt-3.5 text-[32px] font-semibold leading-[1.1] tracking-[-0.04em]">{featured.title}</h2>
            {featured.excerpt ? <p className="mt-3.5 max-w-[460px] leading-relaxed text-muted-foreground">{featured.excerpt}</p> : null}
            <span className="mt-5 inline-block text-sm font-medium text-muted-foreground transition-[color,transform] group-hover:translate-x-1 group-hover:text-foreground">
              Read the post
            </span>
          </div>
          <TraceArt />
        </Link>
      )}

      {filtered.length === 0 ? (
        <div className="px-5 py-20 text-center sm:px-8">
          <p className="font-medium">{posts.length === 0 ? "No posts published yet." : "No posts match that."}</p>
          {posts.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setTag("All")
                setQuery("")
              }}
              className="mt-3 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        byYear.map(([year, items]) => (
          <section key={year} aria-labelledby={`y-${year}`} className="relative grid border-b sm:grid-cols-[minmax(120px,200px)_minmax(0,1fr)]">
            <Corners />
            <h2 id={`y-${year}`} className="border-b px-5 py-5 text-[15px] font-medium text-muted-foreground sm:border-b-0 sm:border-r sm:px-8 sm:py-7">
              {year}
            </h2>
            <div>
              {items.map((post, i) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className={`grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 px-5 py-7 transition-colors hover:bg-background sm:px-8 ${i < items.length - 1 ? "border-b" : ""}`}
                >
                  <span className="text-[17px] font-medium">{post.title}</span>
                  <span className="font-mono text-[13px] text-muted-foreground">{shortDate(post.published_at)}</span>
                  {post.excerpt ? <span className="col-span-2 max-w-[600px] text-sm leading-relaxed text-muted-foreground">{post.excerpt}</span> : null}
                </Link>
              ))}
            </div>
          </section>
        ))
      )}

      {remaining > 0 && (
        <div className="flex justify-center border-b p-8">
          <button
            type="button"
            onClick={() => setShown((n) => n + PAGE)}
            className="h-11 rounded-md border bg-surface px-5 text-sm font-medium transition-colors hover:bg-muted"
          >
            Show older posts
          </button>
        </div>
      )}
    </>
  )
}
