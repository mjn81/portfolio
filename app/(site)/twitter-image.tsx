import { OG_SIZE, shareImage } from "@/lib/og"

export const alt = "Mohammad Javad Najafi, software and AI engineer"
export const size = OG_SIZE
export const contentType = "image/png"

export default function Image() {
  return shareImage({ palette: "home", kicker: "Software and AI engineer", title: "Mohammad Javad Najafi", line: "Servers, retrieval systems and the apps on top of them, built in Tehran." })
}
