import type React from "react"
import Link from "next/link"
import Image from "next/image"
import { px } from "@/components/site/home-sections"
import { CodeCopy, ReadingProgress, Toc } from "@/components/site/article-client"
import { PROFILE } from "@/data/profile"
import { formatDate, type PostDetail, type PostSummary } from "@/lib/content"
import { renderMarkdown } from "@/lib/markdown"

/** The article layout: header, body with outline, previous/next, and a contact prompt. */
export default function ArticleView({
  post,
  older,
  newer,
}: {
  post: PostDetail
  older: PostSummary | null
  newer: PostSummary | null
}) {
  const { html, headings } = renderMarkdown(post.content)
  const authorName = post.author?.name || PROFILE.name
  const initials = authorName
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")

  return (
    <main>
      <ReadingProgress />
        <header className={`${px} pb-14 pt-8`}>
          <Link href="/blog" className="cap rev text-xs text-muted-foreground">
            Back to all writing
          </Link>
          <h1 className="slab rev mt-7 max-w-[900px] text-[clamp(38px,5.6vw,72px)] font-bold leading-[1.06]" style={{ "--d": "60ms" } as React.CSSProperties}>
            {post.title}
            <span className="dot">.</span>
          </h1>
          <div className="site-rule rev mt-7" style={{ "--d": "100ms" } as React.CSSProperties} />
          {post.excerpt ? <p className="slab rev mt-7 max-w-[680px] text-[clamp(19px,1.8vw,23px)] leading-relaxed text-muted-foreground" style={{ "--d": "140ms" } as React.CSSProperties}>{post.excerpt}</p> : null}
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2.5 font-medium text-foreground">
              {post.author?.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={post.author.avatar} alt="" width={28} height={28} className="size-7 rounded-full border object-cover" />
              ) : (
                <span aria-hidden className="inline-flex size-7 items-center justify-center rounded-full border bg-muted text-[11px] text-muted-foreground">
                  {initials}
                </span>
              )}
              {authorName}
            </span>
            {post.published_at ? (
              <time dateTime={post.published_at} className="font-mono text-[13px]">
                {formatDate(post.published_at, "long")}
              </time>
            ) : null}
            {post.read_time ? <span className="font-mono text-[13px]">{post.read_time}</span> : null}
          </div>
        </header>

        {post.image ? (
          <div className={`${px}`}><div className="relative aspect-[2/1] border-2 border-primary bg-muted">
            <Image src={post.image} alt={post.image_alt_text || post.title} fill priority unoptimized sizes="(min-width: 1080px) 1080px, 100vw" className="object-cover" />
          </div></div>
        ) : null}

        {/* Body and contents sit together as one centred block, so the contents list stays close to the text it maps. */}
        <div className={`${px} grid gap-x-16 pb-16 pt-12 lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-x-24`}>
          <article className="min-w-0">
            {headings.length > 0 && (
              <details className="toc-box mb-10 lg:hidden">
                <summary>
                  <span>On this page</span>
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
                    <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </summary>
                <ol>
                  {headings.map((h) => (
                    <li key={h.id} className={h.depth === 3 ? "sub" : undefined}>
                      <a href={`#${h.id}`}>{h.text}</a>
                    </li>
                  ))}
                </ol>
              </details>
            )}
            <div id="post-body" className="article" dangerouslySetInnerHTML={{ __html: html }} />
            <CodeCopy containerId="post-body" />
            {post.tags.length > 0 && (
              <ul aria-label="Topics" className="mt-12 flex flex-wrap gap-2">
                {post.tags.map((t) => (
                  <li key={t} className="rounded-full border px-3 py-1.5 text-[13px] text-muted-foreground">
                    {t}
                  </li>
                ))}
              </ul>
            )}
          </article>
          {headings.length > 0 && (
            <aside className="hidden lg:block">
              <Toc headings={headings} />
            </aside>
          )}
        </div>

        {(older || newer) && (
          <nav aria-label="More posts" className={`grid gap-6 border-t-2 ${px} py-10 sm:grid-cols-2`}>
            {older ? (
              <Link href={`/blog/${older.slug}`} className="group">
                <div className="text-[13px] text-muted-foreground">Previous</div>
                <div className="slab mt-1.5 text-xl font-bold group-hover:text-primary">{older.title}</div>
              </Link>
            ) : (
              <span className="hidden sm:block" />
            )}
            {newer ? (
              <Link href={`/blog/${newer.slug}`} className="group sm:text-right">
                <div className="text-[13px] text-muted-foreground">Next</div>
                <div className="slab mt-1.5 text-xl font-bold group-hover:text-primary">{newer.title}</div>
              </Link>
            ) : null}
          </nav>
        )}

        <div className={`flex flex-wrap items-center justify-between gap-6 border-t-2 ${px} py-12`}>
          <div>
            <p className="slab text-2xl font-bold">Working on something like this?</p>
            <p className="mt-1 text-sm text-muted-foreground">I build backends, apps and AI systems end to end.</p>
          </div>
          <Link href="/contact" className="pbtn">
            Write to me
          </Link>
        </div>
    </main>
  )
}
