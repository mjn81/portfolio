import type { Metadata } from "next"
import { LetsTalk } from "@/components/site/home-sections"
import { getResumeUrl } from "@/lib/content"
import { SITE_NAME, alternates } from "@/lib/seo"

const description = `Write to ${SITE_NAME}, a software and AI engineer in Tehran, about a project, a role or a hard problem.`

export const metadata: Metadata = {
  title: "Contact",
  description,
  alternates: alternates("/contact"),
  openGraph: { title: `Contact | ${SITE_NAME}`, description, url: "/contact", siteName: SITE_NAME, type: "website" },
}

export const revalidate = 300

export default async function ContactPage() {
  const resumeUrl = await getResumeUrl()
  return (
    <main className="pb-16">
      <LetsTalk as="h1" resumeUrl={resumeUrl} />
    </main>
  )
}
