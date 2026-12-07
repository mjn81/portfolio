"use client"

import { BackgroundCubesGrid } from "@/components/ui/background-cubes-grid"
import { useTheme } from "@/components/theme-provider"

// Site grays (see globals.css), so the cubes read as part of the page.
const COLORS = {
  light: { topColor: "#fafafa", leftColor: "#e6e6e6", rightColor: "#d6d6d6", glowColor: "#bdbdbd" },
  dark: { topColor: "#0c0c0c", leftColor: "#1a1a1a", rightColor: "#262626", glowColor: "#3d3d3d" },
} as const

/** Aceternity Background Cubes Grid behind the contact section, under a soft blur. */
export function ContactBackground() {
  const { resolvedTheme } = useTheme()
  const colors = COLORS[resolvedTheme === "light" ? "light" : "dark"]

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <BackgroundCubesGrid {...colors} cellSize={120} />
      <div
        className="absolute inset-0 backdrop-blur-[4px]"
        style={{
          // Even tint so the cubes stay a texture, a little heavier at the
          // edges so the section blends into the page above and below.
          background:
            "radial-gradient(120% 90% at 50% 50%, hsl(var(--surface) / 0.5) 0%, hsl(var(--surface) / 0.75) 100%)",
        }}
      />
    </div>
  )
}
