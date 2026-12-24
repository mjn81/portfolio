import type { Metadata } from "next"
import { LetsTalk } from "@/components/site/home-sections"
import settings from "@/data/settings.json"
import { SITE_NAME } from "@/lib/seo"

const description = `Write to ${SITE_NAME}, a software and AI engineer in Tehran, about a project, a role or a hard problem.`

export const metadata: Metadata = {
  title: "Contact",
  description,
  alternates: { canonical: "/contact" },
  openGraph: { title: `Contact | ${SITE_NAME}`, description, url: "/contact", siteName: SITE_NAME, type: "website" },
}

export default function ContactPage() {
  return (
    <main className="pb-16">
      <LetsTalk as="h1" resumeUrl={settings.resumeUrl || undefined} />
    </main>
  )
}
