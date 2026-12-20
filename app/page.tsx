import { Hero, LetsTalk, SelectedWork, WhatIDo, WorkedAt } from "@/components/site/home-sections"
import { getPublishedProjects } from "@/lib/content"
import settings from "@/data/settings.json"
import { JsonLd } from "@/components/seo/json-ld"
import { homeJsonLd } from "@/lib/seo"

// Re-read projects from the database at most every five minutes.
export const revalidate = 300

export default async function Home() {
  const projects = await getPublishedProjects()
  const resumeUrl = settings.resumeUrl || undefined

  return (
    <main>
      <JsonLd data={homeJsonLd()} />
      <Hero />
      <WhatIDo />
      <SelectedWork projects={projects} />
      <WorkedAt resumeUrl={resumeUrl} />
      <LetsTalk resumeUrl={resumeUrl} />
    </main>
  )
}
