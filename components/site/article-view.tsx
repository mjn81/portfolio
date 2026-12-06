import Link from "next/link"
import Image from "next/image"
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import { Corners, Frame } from "@/components/site/frame"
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
    <Frame>
      <ReadingProgress />
      <Navbar />
      <main>
        <header className="grid-bg relative border-b px-5 pb-14 pt-16 sm:px-8 sm:pt-20">
          <Corners />
          <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M15 18l-6-6 6-6" />
            </svg>
            Writing
          </Link>
          <h1 className="mt-7 max-w-[820px] text-[clamp(34px,5.4vw,60px)] font-semibold leading-[1.03] tracking-[-0.05em]">{post.title}</h1>
          {post.excerpt ? <p className="mt-5 max-w-[620px] text-lg leading-relaxed text-muted-foreground sm:text-[19px]">{post.excerpt}</p> : null}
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
          <div className="relative aspect-[2/1] border-b bg-muted">
            <Image src={post.image} alt={post.image_alt_text || ""} fill priority sizes="(min-width: 1080px) 1080px, 100vw" className="object-cover" />
          </div>
        ) : null}

        <div className="flex flex-wrap-reverse items-stretch">
          <article className="min-w-0 flex-[999_1_560px] px-5 pb-16 pt-12 sm:px-8 lg:border-r">
            <div id="post-body" className="article max-w-[660px]" dangerouslySetInnerHTML={{ __html: html }} />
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
            <aside className="hidden flex-[1_1_220px] px-8 pb-6 pt-12 lg:block">
              <Toc headings={headings} />
            </aside>
          )}
        </div>

        {(older || newer) && (
          <nav aria-label="More posts" className="relative grid gap-px border-t bg-border sm:grid-cols-2">
            <Corners top bottom={false} />
            {older ? (
              <Link href={`/blog/${older.slug}`} className="bg-surface px-5 py-7 transition-colors hover:bg-background sm:px-8">
                <div className="text-[13px] text-muted-foreground">Previous</div>
                <div className="mt-1.5 font-medium">{older.title}</div>
              </Link>
            ) : (
              <span className="hidden bg-surface sm:block" />
            )}
            {newer ? (
              <Link href={`/blog/${newer.slug}`} className="bg-surface px-5 py-7 transition-colors hover:bg-background sm:px-8 sm:text-right">
                <div className="text-[13px] text-muted-foreground">Next</div>
                <div className="mt-1.5 font-medium">{newer.title}</div>
              </Link>
            ) : null}
          </nav>
        )}

        <div className="flex flex-wrap items-center justify-between gap-5 border-y px-5 py-10 sm:px-8">
          <div>
            <p className="font-medium">Working on something like this?</p>
            <p className="mt-1 text-sm text-muted-foreground">I build backends, apps and AI systems end to end.</p>
          </div>
          <a
            href={`mailto:${PROFILE.email}`}
            className="inline-flex h-11 items-center rounded-md bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-85"
          >
            Email me
          </a>
        </div>
      </main>
      <Footer />
    </Frame>
  )
}
