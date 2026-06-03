"use client"

import React from "react"

interface DotBackgroundProps {
  className?: string
  dotSize?: number
  dotColor?: string
  gap?: number
}

export function DotBackground({
  className = "",
  dotSize = 1.2,
  dotColor = "rgba(255,255,255,0.12)",
  gap = 32,
}: DotBackgroundProps) {
  const patternId = "dot-pattern-hero"

  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}>
      <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id={patternId}
            width={gap}
            height={gap}
            patternUnits="userSpaceOnUse"
          >
            <circle
              cx={gap / 2}
              cy={gap / 2}
              r={dotSize}
              fill={dotColor}
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    </div>
  )
}
