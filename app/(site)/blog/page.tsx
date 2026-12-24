import PostList from "@/components/site/post-list"
import { Heading, d, px } from "@/components/site/home-sections"
import { getPublishedPosts } from "@/lib/content"
import { JsonLd } from "@/components/seo/json-ld"
import { blogJsonLd } from "@/lib/seo"
import { BOOK } from "@/data/profile"

export const revalidate = 300

/** The book, drawn in the site's line style: cover, spine, title lines, a small node graph and a ribbon. */
function BookArt() {
  const line = { stroke: "var(--s-line)", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const
  return (
    <svg viewBox="0 0 176 232" width="150" height="198" aria-hidden className="book-art shrink-0" shapeRendering="geometricPrecision">
      {/* Ribbon, hanging out from between the pages */}
      <path d="M108 196 V224 L116.5 217 L125 224 V196 Z" style={{ ...line, fill: "var(--s-dot)" }} />
      {/* Page block: one clean offset slab, no extra page lines */}
      <rect x="16" y="12" width="140" height="192" rx="8" style={{ ...line, fill: "var(--s-paper)" }} />
      {/* Cover */}
      <rect x="6" y="4" width="140" height="192" rx="8" style={{ ...line, fill: "var(--s-surface)" }} />
      {/* Spine */}
      <path d="M14 4 H32 V196 H14 A8 8 0 0 1 6 188 V12 A8 8 0 0 1 14 4 Z" style={{ ...line, fill: "var(--s-fill)" }} />
      {/* Title lines */}
      <path d="M52 44 H122 M52 60 H100" fill="none" style={line} />
      {/* Node-graph mark */}
      <path d="M62 142 L88 116 L114 142 L88 166 Z M88 116 V166" fill="none" style={{ ...line, strokeWidth: 2.5 }} />
      <circle cx="62" cy="142" r="5.5" style={{ fill: "var(--s-line)" }} />
      <circle cx="88" cy="116" r="5.5" style={{ fill: "var(--s-line)" }} />
      <circle cx="114" cy="142" r="5.5" style={{ fill: "var(--s-line)" }} />
      <circle cx="88" cy="166" r="6" style={{ fill: "var(--s-dot)", stroke: "var(--s-surface)", strokeWidth: 2 }} />
    </svg>
  )
}

/** The book card. With an Amazon link set, the whole card is the link. */
function BookCard() {
  const inner = (
    <div className="boxed-inner flex flex-col gap-8 p-7 sm:flex-row sm:items-center sm:gap-12 sm:p-12">
      <BookArt />
      <div>
        <p className="cap text-[11px] text-[var(--s-muted)]">Book, {BOOK.year}</p>
        <h2 className="slab mt-3 text-[clamp(30px,3.4vw,44px)] font-bold leading-tight">
          {BOOK.title}
          <span className="dot">.</span>
        </h2>
        <p className="mt-3.5 max-w-[620px] text-lg leading-[1.65] text-[var(--s-muted)]">
          Co-authored with {BOOK.coauthor}. {BOOK.summary}
        </p>
        {BOOK.amazon ? <span className="pbtn mt-8">Get it on Amazon</span> : null}
      </div>
    </div>
  )
  return BOOK.amazon ? (
    <a href={BOOK.amazon} target="_blank" rel="noopener noreferrer" className="boxed mr-[14px]" aria-label={`${BOOK.title} on Amazon`}>
      {inner}
    </a>
  ) : (
    <div className="boxed mr-[14px]">{inner}</div>
  )
}

export default async function BlogPage() {
  const posts = await getPublishedPosts(200)

  return (
    <main>
      <JsonLd data={blogJsonLd(posts)} />
      <section className={`${px} pt-10`}>
        <Heading as="h1" className="rev">Writing</Heading>
        <div className="site-rule rev mt-7" style={d(60)} />
        <p className="slab rev mt-8 max-w-[700px] text-[clamp(20px,2vw,25px)] leading-[1.6]" style={d(120)}>
          Notes on backends, retrieval and the systems around them, plus a book.
        </p>
      </section>

      <section className={`${px} rev pt-16`} style={d(200)}>
        <BookCard />
      </section>

      <section className={`${px} pb-24 pt-24`}>
        <Heading>Posts</Heading>
        <PostList posts={posts} />
      </section>
    </main>
  )
}
