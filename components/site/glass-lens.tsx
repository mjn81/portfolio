"use client"

import { useState, type ReactNode } from "react"
import { Lens } from "@/components/ui/lens"
import { LiquidGlass } from "@/components/ui/liquid-glass"

const SIZE = 220

/**
 * A magnifier: Aceternity's Lens zooms the cover under the cursor, and an
 * Aceternity Liquid Glass circle of the same size sits on top. The glass rim
 * covers most of the radius, so the zoomed image curves like it does under a
 * real domed loupe, and the overlay adds the highlights of thick glass.
 */
export function GlassLens({ children }: { children: ReactNode }) {
  const [hovering, setHovering] = useState(false)
  const [pos, setPos] = useState({ x: 0, y: 0 })

  return (
    <div
      className="relative"
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        setPos({ x: e.clientX - r.left, y: e.clientY - r.top })
      }}
    >
      <Lens zoomFactor={1.8} lensSize={SIZE} hovering={hovering} setHovering={setHovering}>
        {children}
      </Lens>
      <LiquidGlass
        aria-hidden
        radius={SIZE / 2}
        bevelDepth={38}
        scale={64}
        aberration={1}
        frost={0}
        tint={0.02}
        className="pointer-events-none absolute left-0 top-0 z-30 transition-[opacity,scale] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
        style={{
          width: SIZE,
          height: SIZE,
          transform: `translate(${pos.x - SIZE / 2}px, ${pos.y - SIZE / 2}px)`,
          opacity: hovering ? 1 : 0,
          scale: hovering ? "1" : "0.7",
          boxShadow: [
            "0 18px 40px -8px rgba(0,0,0,0.45)",
            "0 4px 10px rgba(0,0,0,0.2)",
            "inset 0 1.5px 0.5px rgba(255,255,255,0.85)",
            "inset 0 -2px 1px rgba(0,0,0,0.25)",
            "inset 0 0 0 1px rgba(255,255,255,0.35)",
            "inset 0 0 18px rgba(255,255,255,0.18)",
          ].join(", "),
        }}
      >
        <span
          className="absolute inset-0 rounded-[inherit]"
          style={{
            background: [
              "radial-gradient(120% 90% at 28% 18%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.08) 32%, rgba(255,255,255,0) 46%)",
              "radial-gradient(60% 40% at 72% 88%, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 70%)",
            ].join(", "),
          }}
        />
      </LiquidGlass>
    </div>
  )
}
