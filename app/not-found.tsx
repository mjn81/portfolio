import Link from "next/link"
import { Heading, px } from "@/components/site/home-sections"

export default function NotFound() {
  return (
    <main className={`${px} pb-32 pt-10`}>
      <p className="cap text-xs text-[var(--s-muted)]">Error 404</p>
      <Heading as="h1" className="mt-6">This page doesn&apos;t exist</Heading>
      <p className="slab mt-6 max-w-[520px] text-xl leading-relaxed text-[var(--s-muted)]">
        The link may be old, or the post may have moved. Start from the home page or the writing.
      </p>
      <div className="mt-12 flex flex-wrap gap-6">
        <Link href="/" className="pbtn">Go home</Link>
        <Link href="/blog" className="pbtn">Read the writing</Link>
      </div>
    </main>
  )
}
