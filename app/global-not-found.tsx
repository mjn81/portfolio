// A URL that matches no route at all. The app has two root layouts (the site and
// the CMS), so this page brings its own document: the site's styles, fonts and header.
import "./(site)/globals.css"
import "./(site)/palettes.css"
import "./(site)/site.css"
import type { Metadata } from "next"
import SiteDocument from "@/components/site/document"
import NotFound from "./(site)/not-found"

export const metadata: Metadata = {
  title: "Page not found | Mohammad Javad Najafi",
  robots: { index: false },
}

export default function GlobalNotFound() {
  return (
    <SiteDocument>
      <NotFound />
    </SiteDocument>
  )
}
