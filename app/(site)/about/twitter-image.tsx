import { OG_SIZE, shareImage } from "@/lib/og"

export const alt = "About Mohammad Javad Najafi"
export const size = OG_SIZE
export const contentType = "image/png"

export default function Image() {
  return shareImage({ palette: "about", kicker: "About", title: "Mohammad Javad Najafi", line: "Where I've worked, what I studied and the tools I use." })
}
