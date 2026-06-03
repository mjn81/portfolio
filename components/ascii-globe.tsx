"use client"

import React, { useEffect, useRef, useState } from "react"

export const AsciiGlobe = () => {
  const preRef = useRef<HTMLPreElement>(null)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    checkMobile()
    window.addEventListener("resize", checkMobile)
    return () => window.removeEventListener("resize", checkMobile)
  }, [])

  useEffect(() => {
    let animationFrameId: number
    let A = 0 // rotation angle around X
    let B = 0 // rotation angle around Y

    // Width and height of the character grid
    const width = isMobile ? 38 : 52
    const height = isMobile ? 22 : 30

    const renderFrame = () => {
      const b: string[] = Array(width * height).fill(" ")
      const z: number[] = Array(width * height).fill(0)

      A += 0.015
      B += 0.01

      const cosA = Math.cos(A)
      const sinA = Math.sin(A)
      const cosB = Math.cos(B)
      const sinB = Math.sin(B)

      // Render a sphere/globe by drawing latitude/longitude rings
      // theta goes from 0 to pi (latitude)
      // phi goes from 0 to 2*pi (longitude)
      const thetaSpacing = 0.07
      const phiSpacing = 0.03

      for (let theta = 0; theta < Math.PI; theta += thetaSpacing) {
        const cosTheta = Math.cos(theta)
        const sinTheta = Math.sin(theta)

        for (let phi = 0; phi < 2 * Math.PI; phi += phiSpacing) {
          const cosPhi = Math.cos(phi)
          const sinPhi = Math.sin(phi)

          // 3D coordinates before rotation
          // We add some gridlines for latitude and longitude rings to make it look like a globe
          // Check if we are near a grid line (parallels or meridians)
          const isGrid = 
            Math.abs((phi * 6 / Math.PI) % 1) < 0.1 || 
            Math.abs((theta * 6 / Math.PI) % 1) < 0.1

          if (!isGrid) continue

          const x = sinTheta * cosPhi
          const y = cosTheta
          const z3d = sinTheta * sinPhi

          // Rotate X
          const x1 = x
          const y1 = y * cosA - z3d * sinA
          const z1 = y * sinA + z3d * cosA

          // Rotate Y
          const x2 = x1 * cosB + z1 * sinB
          const y2 = y1
          const z2 = -x1 * sinB + z1 * cosB

          // Camera distance projection
          const ooz = 1 / (z2 + 2.5) // one over z
          const xp = Math.floor(width / 2 + (isMobile ? 16 : 22) * x2 * ooz * 1.5)
          const yp = Math.floor(height / 2 + (isMobile ? 9 : 12) * y2 * ooz)

          const idx = xp + yp * width

          if (xp >= 0 && xp < width && yp >= 0 && yp < height) {
            // Choose character based on depth (z coordinate) for shading
            const luminance = Math.floor((z2 + 1) * 4) // scale depth to 0-8 range
            const chars = ".,-~:;=!*#$@"
            const char = chars[Math.min(Math.max(luminance, 0), chars.length - 1)]

            if (ooz > z[idx]) {
              z[idx] = ooz
              b[idx] = char
            }
          }
        }
      }

      // Convert buffer array to string with newlines
      let output = ""
      for (let i = 0; i < height; i++) {
        for (let j = 0; j < width; j++) {
          output += b[j + i * width]
        }
        output += "\n"
      }

      if (preRef.current) {
        preRef.current.textContent = output
      }

      animationFrameId = requestAnimationFrame(renderFrame)
    }

    renderFrame()

    return () => {
      cancelAnimationFrame(animationFrameId)
    }
  }, [isMobile])

  return (
    <div className="flex items-center justify-center p-2 rounded-xl bg-muted/5 border border-border/40 select-none">
      <pre 
        ref={preRef} 
        className="font-code text-[9px] md:text-[10px] leading-[1.05] text-muted-foreground/30 dark:text-muted-foreground/20 font-bold select-none pointer-events-none"
      />
    </div>
  )
}
