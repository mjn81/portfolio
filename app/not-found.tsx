import Link from "next/link"
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import { Corners, Frame } from "@/components/site/frame"

export default function NotFound() {
  return (
    <Frame>
      <Navbar />
      <main className="grid-bg relative border-b px-5 py-28 sm:px-8 sm:py-36">
        <Corners />
        <p className="font-mono text-[13px] text-muted-foreground">404</p>
        <h1 className="mt-4 text-[clamp(40px,6vw,72px)] font-semibold leading-none tracking-[-0.055em]">This page doesn&apos;t exist.</h1>
        <p className="mt-5 max-w-[460px] text-lg leading-relaxed text-muted-foreground">
          The link may be old, or the post may have moved. Start from the home page or the blog.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/" className="inline-flex h-11 items-center rounded-md bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-85">
            Go home
          </Link>
          <Link href="/blog" className="inline-flex h-11 items-center rounded-md border bg-surface px-5 text-sm font-medium transition-colors hover:bg-muted">
            Read the blog
          </Link>
        </div>
      </main>
      <Footer />
    </Frame>
  )
}
