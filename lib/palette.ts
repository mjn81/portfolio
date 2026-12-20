import { PROJECT_DETAILS } from "@/data/project-details"

/** Which colour set a page uses (app/palettes.css). */
export function paletteFor(pathname: string | null | undefined): string {
  const path = pathname ?? "/"
  if (path.startsWith("/projects/")) {
    const slug = decodeURIComponent(path.split("/")[2] ?? "")
    return PROJECT_DETAILS[slug]?.palette ?? "home"
  }
  if (path.startsWith("/blog")) return "writing"
  if (path.startsWith("/about")) return "about"
  if (path.startsWith("/contact")) return "contact"
  return "home"
}
