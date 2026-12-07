import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import Hero from "@/components/site/hero"
import { Frame } from "@/components/site/frame"
import { Academic, Contact, Experience, Projects, Stack, Writing } from "@/components/site/home-sections"
import { getPublishedPosts, getPublishedProjects } from "@/lib/content"
import settings from "@/data/settings.json"
import { JsonLd } from "@/components/seo/json-ld"
import { homeJsonLd } from "@/lib/seo"

// Re-read posts and projects from the database at most every five minutes.
export const revalidate = 300

export default async function Home() {
  const [posts, projects] = await Promise.all([getPublishedPosts(3), getPublishedProjects()])
  const latest = posts[0] ? { title: posts[0].title, slug: posts[0].slug } : null

  return (
    <Frame>
      <JsonLd data={homeJsonLd()} />
      <Navbar />
      <main>
        <Hero resumeUrl={settings.resumeUrl || undefined} latestPost={latest} />
        <Experience />
        <Stack />
        <Projects fromDb={projects} />
        <Writing posts={posts} />
        <Academic />
        <Contact />
      </main>
      <Footer />
    </Frame>
  )
}
