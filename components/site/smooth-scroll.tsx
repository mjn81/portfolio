"use client"

import { useEffect } from "react"
import Lenis from "lenis"
import "lenis/dist/lenis.css"

/** Eased page scrolling for the public pages; native scrolling under reduced motion. */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const lenis = new Lenis({
      lerp: 0.1,
      wheelMultiplier: 1,
      autoRaf: true,
      // In-page links glide too, stopping below the sticky navbar.
      anchors: { offset: -64 },
    })
    return () => lenis.destroy()
  }, [])
  return null
}
