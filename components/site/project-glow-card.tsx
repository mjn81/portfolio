"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { GlowingEffect } from "@/components/ui/glowing-effect"

const NEUTRAL = "rgb(150, 155, 165)"

function toHsl(r: number, g: number, b: number): [number, number] {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  if (d === 0) return [0, 0]
  const l = (max + min) / 2
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [(h * 60 + 360) % 360, Math.min(1, s)]
}

/**
 * Finds the cover's brand color: the most common strongly coloured hue, not
 * the average (which turns muddy). Reads the already loaded, same-origin
 * next/image file, so no extra request is made.
 */
function accentFrom(img: HTMLImageElement): string | null {
  const w = 80
  const h = 50
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  try {
    ctx.drawImage(img, 0, 0, w, h)
    const { data } = ctx.getImageData(0, 0, w, h)
    const bins = Array.from({ length: 24 }, () => ({ weight: 0, r: 0, g: 0, b: 0 }))
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i] / 255
      const g = data[i + 1] / 255
      const b = data[i + 2] / 255
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      const l = (max + min) / 2
      const d = max - min
      if (d === 0) continue
      const s = d / (1 - Math.abs(2 * l - 1))
      if (s < 0.35 || l < 0.2 || l > 0.85) continue
      let hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
      hue = (hue * 60 + 360) % 360
      const bin = bins[Math.floor(hue / 15)]
      const weight = s * s
      bin.weight += weight
      bin.r += data[i] * weight
      bin.g += data[i + 1] * weight
      bin.b += data[i + 2] * weight
    }
    const top = bins.reduce((a, b) => (b.weight > a.weight ? b : a))
    if (top.weight < 3) return null
    // Keep the cover's hue, but give every glow the same vividness so it
    // reads on both themes instead of coming out dull or washed out.
    const [hue, sat] = toHsl(top.r / top.weight, top.g / top.weight, top.b / top.weight)
    return `hsl(${Math.round(hue)} ${Math.round(Math.max(sat, 0.65) * 100)}% 60%)`
  } catch {
    return null
  }
}

export function ProjectGlowCard({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  const [color, setColor] = useState(NEUTRAL)

  useEffect(() => {
    const img = ref.current?.querySelector("img")
    if (!img) return
    const read = () => setColor(accentFrom(img) ?? NEUTRAL)
    if (img.complete && img.naturalWidth > 0) read()
    else img.addEventListener("load", read, { once: true })
    return () => img.removeEventListener("load", read)
  }, [])

  return (
    <article ref={ref} className={className}>
      <GlowingEffect color={color} spread={40} glow disabled={false} proximity={64} inactiveZone={0.01} borderWidth={1} />
      {children}
    </article>
  )
}
