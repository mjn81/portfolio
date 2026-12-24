"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import type { PostSummary } from "@/lib/content"

const PAGE = 12

function date(value: string | null) {
  if (!value) return ""
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })
}

/* The list swaps the page's loud rose accent for a quiet dusty clay, inside this block only.
   Light #9b5c52 is 4.8:1 on the paper, dark #e2ae9c is 8.9:1, so text set in it stays AA.
   Overriding --s-line and --s-fill here also calms the search field and the title hover. */
const CALM =
  "[--s-line:#9b5c52] [--s-fill:#f3e2da] dark:[--s-line:#e2ae9c] dark:[--s-fill:#4e3532]"

/* Rows added by scrolling fade up a few pixels; nothing moves for reduced motion. */
const KEYFRAMES = "@keyframes pl-in{from{opacity:0;transform:translateY(8px)}}"

function Cover({ p, index }: { p: PostSummary; index: number }) {
  const src = p.cover_card || p.cover_thumb
  if (!src) {
    // No cover: a quiet dotted tile on wide screens, nothing on phones.
    return (
      <span
        aria-hidden
        className="hidden aspect-[16/9] rounded-lg border-2 border-[color-mix(in_srgb,var(--s-line)_22%,transparent)] md:block"
        style={{
          background:
            "radial-gradient(circle, color-mix(in srgb, var(--s-line) 28%, transparent) 1.4px, transparent 1.8px) 0 0 / 9px 9px, var(--s-paper)",
        }}
      />
    )
  }
  const srcSet = p.cover_thumb && p.cover_card && p.cover_thumb !== p.cover_card ? `${p.cover_thumb} 480w, ${p.cover_card} 1200w` : undefined
  return (
    <span className="block aspect-[16/9] overflow-hidden rounded-lg border-2 border-[color-mix(in_srgb,var(--s-line)_22%,transparent)] bg-[var(--s-paper)]">
      {/* Plain img, like the other covers: the webp files are served as they are. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        srcSet={srcSet}
        sizes="(min-width: 768px) 240px, 92vw"
        alt={p.cover_alt || ""}
        width={1600}
        height={900}
        loading={index < 3 ? "eager" : "lazy"}
        decoding="async"
        className="size-full object-cover"
      />
    </span>
  )
}

/** Every post, filterable by topic and searchable; more load as you near the end. */
export default function PostList({ posts }: { posts: PostSummary[] }) {
  const [tag, setTag] = useState("All")
  const [query, setQuery] = useState("")
  const [shown, setShown] = useState(PAGE)
  const sentinel = useRef<HTMLDivElement>(null)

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

  const more = filtered.length > shown

  // Watch a marker below the list; when it comes within reach, show the next page.
  // Re-observing after each page makes a still-visible marker fire again on tall screens.
  useEffect(() => {
    const el = sentinel.current
    if (!more || !el || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setShown((n) => n + PAGE)
      },
      { rootMargin: "0px 0px 600px 0px" },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [more, shown])

  if (posts.length === 0) {
    return <p className="mt-8 max-w-[520px] text-lg leading-relaxed text-[var(--s-muted)]">The first posts are on the way. Until then, the book above is the long read.</p>
  }

  const list = filtered.slice(0, shown)
  return (
    <div className={`mt-8 ${CALM}`}>
      <style>{KEYFRAMES}</style>
      <div className="flex flex-wrap items-center gap-3">
        {tags.length > 2 &&
          tags.slice(0, 8).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tag === t}
              onClick={() => {
                setTag(t)
                setShown(PAGE)
              }}
              className="h-9 rounded-full border-2 border-[color-mix(in_srgb,var(--s-line)_38%,transparent)] px-4 text-sm font-semibold text-[var(--s-muted)] transition-colors hover:border-[var(--s-line)] hover:text-[var(--s-ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--s-line)] aria-pressed:border-[var(--s-line)] aria-pressed:bg-[var(--s-fill)] aria-pressed:text-[var(--s-ink)]"
            >
              {t}
            </button>
          ))}
        <label className="ml-auto w-full sm:w-64">
          <span className="sr-only">Search posts</span>
          <input type="search" value={query} onChange={(e) => {
              setQuery(e.target.value)
              setShown(PAGE)
            }} placeholder="Search posts" className="field !py-2" />
        </label>
      </div>
      <ul className="mt-8">
        {list.map((p, i) => (
          <li key={p.id} className={i >= PAGE ? "motion-safe:animate-[pl-in_420ms_cubic-bezier(0.22,1,0.36,1)_both]" : undefined}>
            <Link
              href={`/blog/${p.slug}`}
              className="ml !grid-cols-1 !items-start gap-4 border-t-2 border-[var(--s-rule)] !py-7 md:!grid-cols-[130px_minmax(0,1fr)_200px] md:!gap-6 lg:!grid-cols-[150px_minmax(0,1fr)_240px] lg:!gap-8"
            >
              <span className="order-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 md:order-none md:flex-col md:pt-1.5">
                <span className="slab text-[17px] text-[var(--s-muted)]">{date(p.published_at)}</span>
                {p.read_time ? <span className="text-[15px] text-[var(--s-muted)]">{p.read_time}</span> : null}
              </span>
              <span className="order-3 md:order-none">
                <span className="big block !text-[clamp(26px,3vw,34px)]">{p.title}</span>
                {p.excerpt ? <span className="mt-2 block text-[17px] leading-relaxed text-[var(--s-muted)]">{p.excerpt}</span> : null}
              </span>
              <span className="order-1 md:order-none">
                <Cover p={p} index={i} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {filtered.length === 0 && <p className="mt-6 text-[var(--s-muted)]">No posts match. Try another topic or a shorter search.</p>}
      <p className="sr-only" role="status" aria-live="polite">
        {filtered.length ? `Showing ${list.length} of ${filtered.length} posts` : "No posts match"}
      </p>
      {more && (
        // The marker the scroll watcher looks for; the button stays for keyboards and old browsers.
        <div ref={sentinel} className="mt-10">
          <button type="button" className="pbtn" onClick={() => setShown((n) => n + PAGE)}>
            Show more posts
          </button>
        </div>
      )}
    </div>
  )
}
