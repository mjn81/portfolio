import { OG_SIZE, shareImage } from "@/lib/og"

export const alt = "Contact Mohammad Javad Najafi"
export const size = OG_SIZE
export const contentType = "image/png"

export default function Image() {
  return shareImage({ palette: "contact", kicker: "Contact", title: "Let's talk", line: "Send a message, or reach me by email, GitHub or LinkedIn." })
}
