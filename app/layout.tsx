import type React from "react"
import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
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

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
})

const description = SITE_DESCRIPTION

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
  colorScheme: "light dark",
}

export const metadata: Metadata = {
  title: {
    template: '%s | Mohammad Javad Najafi',
    default: 'Mohammad Javad Najafi | Full-Stack Software & AI Engineer',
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
    title: 'Mohammad Javad Najafi | Full-Stack Software & AI Engineer',
    description,
    url: '/',
    siteName: 'Mohammad Javad Najafi',
    images: [
      {
        url: '/opengraph-image.jpeg',
        width: 1200,
        height: 630,
        alt: 'Mohammad Javad Najafi Portfolio',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  alternates: {
    canonical: '/',
    types: { 'application/rss+xml': [{ url: '/blog/feed.xml', title: 'Writing | Mohammad Javad Najafi' }] },
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mohammad Javad Najafi | Full-Stack Software & AI Engineer',
    description,
    images: ['/opengraph-image.jpeg'],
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
      className={`${geist.variable} ${geistMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="font-sans">
        <ThemeProvider>
          {children}
          <Toaster />
          <CookieConsent />
        </ThemeProvider>
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  )
}
