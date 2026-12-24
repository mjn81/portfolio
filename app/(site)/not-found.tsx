import type { Metadata } from "next"
import Link from "next/link"
import { ErrorLayout, PageLink } from "@/components/site/error-views"
import { NOT_FOUND_ART } from "@/components/site/error-art"
import { formatDate, getPublishedPosts, type PostSummary } from "@/lib/content"

export const metadata: Metadata = { title: "Page not found", robots: { index: false } }

async function recentPosts(): Promise<PostSummary[]> {
  try {
    return await getPublishedPosts(3)
  } catch {
    return []
  }
}

export default async function NotFound() {
  const posts = await recentPosts()
  return (
    <ErrorLayout
      code="Error 404"
      title={<>This link came<br className="hidden sm:inline" /> unplugged</>}
      lead="The page may have moved, or the address has a typo. Here are good places to pick up from."
      art={NOT_FOUND_ART}
      actions={<><PageLink href="/">Go home</PageLink><PageLink href="/blog">Read the writing</PageLink></>}
    >
      {posts.length > 0 && (
        <section aria-labelledby="recent-writing" className="mt-20 border-t border-[var(--s-rule)] pt-8">
          <h2 id="recent-writing" className="cap text-xs text-[var(--s-muted)]">Recent writing</h2>
          <ul className="mt-4">
            {posts.map((p) => (
              <li key={p.id} className="border-b border-[var(--s-rule)]">
                <Link href={`/blog/${p.slug}`} className="error-post flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8">
                  <span className="slab text-lg font-semibold leading-snug text-[var(--s-ink)]">{p.title}</span>
                  {p.published_at && <span className="shrink-0 text-sm text-[var(--s-muted)]">{formatDate(p.published_at)}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </ErrorLayout>
  )
}
