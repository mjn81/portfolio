import type { Metadata } from "next"
import { Hero, LetsTalk, SelectedWork, WhatIDo, WorkedAt } from "@/components/site/home-sections"
import { getPublishedProjects, getResumeUrl } from "@/lib/content"
import { JsonLd } from "@/components/seo/json-ld"
import { alternates, homeJsonLd } from "@/lib/seo"

// Re-read projects from the database at most every five minutes.
export const revalidate = 300

export const metadata: Metadata = { alternates: alternates("/") }

export default async function Home() {
  const [projects, resumeUrl] = await Promise.all([getPublishedProjects(), getResumeUrl()])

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
