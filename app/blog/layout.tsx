import type { Metadata } from "next"
import type { ReactNode } from "react"
import { BLOG_DESCRIPTION, BLOG_TITLE, OG_IMAGE, SITE_NAME } from "@/lib/seo"

export const metadata: Metadata = {
  title: BLOG_TITLE,
  description: BLOG_DESCRIPTION,
  keywords: [
    "Mohammad Javad Najafi", "software engineering blog", "AI engineering", "backend systems",
    "RAG", "LLM in production", "Go", "Node.js", "system design", "machine learning",
  ],
  alternates: {
    canonical: "/blog",
    types: { "application/rss+xml": [{ url: "/blog/feed.xml", title: `Writing | ${SITE_NAME}` }] },
  },
  openGraph: {
    title: `${BLOG_TITLE} | ${SITE_NAME}`,
    description: BLOG_DESCRIPTION,
    url: "/blog",
    siteName: SITE_NAME,
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: `Writing by ${SITE_NAME}` }],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${BLOG_TITLE} | ${SITE_NAME}`,
    description: BLOG_DESCRIPTION,
    images: [OG_IMAGE],
  },
}

export default function BlogListLayout({ children }: { children: ReactNode }) {
  return children
}
