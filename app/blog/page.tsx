import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import PostList from "@/components/site/post-list"
import { Corners, Frame } from "@/components/site/frame"
import { getPublishedPosts } from "@/lib/content"
import { JsonLd } from "@/components/seo/json-ld"
import { blogJsonLd } from "@/lib/seo"

export const revalidate = 300

export default async function BlogPage() {
  const posts = await getPublishedPosts(200)

  return (
    <Frame>
      <JsonLd data={blogJsonLd(posts)} />
      <Navbar />
      <main>
        <header className="relative overflow-hidden border-b px-5 pb-14 pt-20 sm:px-8 sm:pt-24">
          <Corners />
          <div aria-hidden className="grid-bg grid-wipe absolute inset-0 [mask-image:linear-gradient(#000_40%,transparent)]" />
          <div className="relative">
            <h1 className="text-[clamp(44px,6vw,72px)] font-semibold leading-none tracking-[-0.055em]">Writing</h1>
            <p className="mt-5 max-w-[520px] text-lg leading-relaxed text-muted-foreground">
              Notes on backend systems, AI in production, and the work in between.
            </p>
          </div>
        </header>
        <PostList posts={posts} />
      </main>
      <Footer />
    </Frame>
  )
}
