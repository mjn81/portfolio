import type React from "react"
import type { Metadata, Viewport } from "next"
import { Bitter, Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
import "./palettes.css"
import "./site.css"
import SiteShell from "@/components/site/shell"
import { ThemeProvider, themeInitScript } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import { CookieConsent } from "@/components/cookie-consent"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { Analytics } from '@vercel/analytics/next'
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo"

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
})

const bitter = Bitter({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-bitter",
  display: "swap",
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
})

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
  alternates: {
    canonical: '/',
    types: { 'application/rss+xml': [{ url: '/blog/feed.xml', title: 'Writing | Mohammad Javad Najafi' }] },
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
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geist.variable} ${geistMono.variable} ${bitter.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="font-sans">
        <ThemeProvider>
          <SiteShell>{children}</SiteShell>
          <Toaster />
          <CookieConsent />
        </ThemeProvider>
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  )
}
