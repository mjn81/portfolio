"use client"

import React, { useRef, useEffect } from "react"
import { motion, useMotionTemplate, useMotionValue } from "framer-motion"
import { cn } from "@/lib/utils"

interface GlowingEffectProps {
  children: React.ReactNode
  className?: string
  glowClassName?: string
  disabled?: boolean
  glow?: boolean
  variant?: "default" | "white"
  spread?: number
  blur?: number
  borderWidth?: number
}

export const GlowingEffect = ({
  children,
  className,
  glowClassName,
  disabled = false,
  glow = true,
  variant = "white",
  spread = 120,
  blur = 24,
  borderWidth = 1.5,
}: GlowingEffectProps) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const mouseX = useMotionValue(-2000)
  const mouseY = useMotionValue(-2000)

  // Global mousemove listener — works even when cursor is between cards
  useEffect(() => {
    if (disabled) return

    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      // Position relative to this card
      mouseX.set(e.clientX - rect.left)
      mouseY.set(e.clientY - rect.top)
    }

    const handleGlobalMouseLeave = () => {
      mouseX.set(-2000)
      mouseY.set(-2000)
    }

    window.addEventListener("mousemove", handleGlobalMouseMove)
    document.addEventListener("mouseleave", handleGlobalMouseLeave)

    return () => {
      window.removeEventListener("mousemove", handleGlobalMouseMove)
      document.removeEventListener("mouseleave", handleGlobalMouseLeave)
    }
  }, [disabled, mouseX, mouseY])

  // Glow colors — distance-based intensity via radial gradient
  const glowColor = variant === "white"
    ? "rgba(255, 255, 255, 0.12)"
    : "rgba(59, 130, 246, 0.12)"

  // Active glowing border color (when cursor is close)
  const activeBorderColor = variant === "white"
    ? "rgba(255, 255, 255, 0.45)"
    : "rgba(59, 130, 246, 0.45)"

  // Base faint border color (when cursor is far away)
  const baseBorderColor = variant === "white"
    ? "rgba(255, 255, 255, 0.1)"
    : "rgba(59, 130, 246, 0.1)"

  // Card background color
  const cardBgColor = "rgba(10, 10, 10, 0.92)"

  const background = useMotionTemplate`radial-gradient(
    ${spread}px circle at ${mouseX}px ${mouseY}px,
    ${glowColor},
    transparent 80%
  )`

  // Beautiful, mathematically perfect border gradient: active glowing color near cursor, base border color elsewhere
  const borderBackground = useMotionTemplate`radial-gradient(
    ${spread * 1.2}px circle at ${mouseX}px ${mouseY}px,
    ${activeBorderColor},
    ${baseBorderColor} 80%
  )`

  return (
    <motion.div
      ref={containerRef}
      className={cn(
        "relative rounded-xl p-[1px] overflow-hidden transition-all duration-300",
        className
      )}
      style={{
        background: glow && !disabled ? borderBackground : baseBorderColor,
      }}
    >
      {/* Background glow bloom behind card */}
      {glow && !disabled && (
        <motion.div
          className={cn(
            "absolute inset-0 pointer-events-none z-0 opacity-100 transition-opacity duration-300",
            glowClassName
          )}
          style={{
            background,
            filter: `blur(${blur}px)`,
          }}
        />
      )}

      {/* Content wrapper with card background — offsets padding by exactly 1px for a seamless, sharp border */}
      <div 
        className="relative z-20 w-full h-full rounded-[11px] overflow-hidden"
        style={{ backgroundColor: cardBgColor }}
      >
        {children}
      </div>
    </motion.div>
  )
}
