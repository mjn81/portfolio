"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import type { PostSummary } from "@/lib/content"

const PAGE = 12

function date(value: string | null) {
  if (!value) return ""
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })
}

/** Every post, filterable by topic and searchable. */
export default function PostList({ posts }: { posts: PostSummary[] }) {
  const [tag, setTag] = useState("All")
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
      (p) => (tag === "All" || p.tags.includes(tag)) && (!q || p.title.toLowerCase().includes(q) || (p.excerpt ?? "").toLowerCase().includes(q)),
    )
  }, [posts, tag, query])

  if (posts.length === 0) {
    return <p className="mt-8 max-w-[520px] text-lg leading-relaxed text-[var(--s-muted)]">The first posts are on the way. Until then, the book above is the long read.</p>
  }

  const list = filtered.slice(0, shown)
  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center gap-3">
        {tags.length > 2 &&
          tags.slice(0, 8).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tag === t}
              onClick={() => setTag(t)}
              className="h-9 rounded-full border-2 border-[var(--s-line)] px-4 text-sm font-semibold text-[var(--s-line)] transition-colors aria-pressed:bg-[var(--s-line)] aria-pressed:text-white"
            >
              {t}
            </button>
          ))}
        <label className="ml-auto w-full sm:w-64">
          <span className="sr-only">Search posts</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search posts" className="field !py-2" />
        </label>
      </div>
      <ul className="mt-8">
        {list.map((p) => (
          <li key={p.id}>
            <Link href={`/blog/${p.slug}`} className="ml !grid-cols-1 gap-2 border-t-2 border-[var(--s-rule)] !py-7 sm:!grid-cols-[150px_minmax(0,1fr)_110px]">
              <span className="slab text-[17px] text-[var(--s-muted)]">{date(p.published_at)}</span>
              <span>
                <span className="big block !text-[clamp(26px,3vw,34px)]">{p.title}</span>
                {p.excerpt ? <span className="mt-2 block text-[17px] leading-relaxed text-[var(--s-muted)]">{p.excerpt}</span> : null}
              </span>
              <span className="text-[15px] text-[var(--s-muted)] sm:text-right">{p.read_time}</span>
            </Link>
          </li>
        ))}
      </ul>
      {filtered.length === 0 && <p className="mt-6 text-[var(--s-muted)]">No posts match. Try another topic or a shorter search.</p>}
      {filtered.length > list.length && (
        <button type="button" className="pbtn mt-10" onClick={() => setShown((n) => n + PAGE)}>
          Show more posts
        </button>
      )}
    </div>
  )
}
