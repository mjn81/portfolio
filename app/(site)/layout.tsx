import type React from "react"
import type { Metadata, Viewport } from "next"
import "./globals.css"
import "./palettes.css"
import "./site.css"
import "@/styles/seal.css"
import SiteDocument from "@/components/site/document"
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo"

const description = SITE_DESCRIPTION

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#06060b" },
  ],
  colorScheme: "light dark",
}

export const metadata: Metadata = {
  title: {
    template: '%s | Mohammad Javad Najafi',
    default: 'Mohammad Javad Najafi | Software and AI Engineer',
  },
  description,
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: 'technology',
  formatDetection: { email: false, address: false, telephone: false },
  keywords: [
    'Mohammad Javad Najafi', 'Software Engineer', 'AI Engineer', 'Portfolio',
    'Machine Learning', 'Full Stack', 'Go', 'React', 'Next.js', 'TypeScript',
    'Node.js', 'RAG', 'WebRTC', 'Blog'
  ],
  openGraph: {
    title: 'Mohammad Javad Najafi | Software and AI Engineer',
    description,
    url: '/',
    siteName: 'Mohammad Javad Najafi',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mohammad Javad Najafi | Software and AI Engineer',
    description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return <SiteDocument>{children}</SiteDocument>
}
