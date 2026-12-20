import { OG_SIZE, shareImage } from "@/lib/og"

export const alt = "Writing by Mohammad Javad Najafi"
export const size = OG_SIZE
export const contentType = "image/png"

export default function Image() {
  return shareImage({ palette: "writing", kicker: "Writing", title: "Writing on backends and AI", line: "Retrieval, backend systems and AI in production, plus a book." })
}
