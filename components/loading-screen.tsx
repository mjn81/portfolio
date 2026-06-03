"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"

const LoadingScreen = () => {
  const [isComplete, setIsComplete] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsComplete(true)
    }, 1000)

    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = "auto"
    }
  }, [])

  return (
    <motion.div
      className="fixed top-0 left-0 w-screen h-screen z-[100] flex flex-col items-center justify-center bg-background"
      initial={{ opacity: 1 }}
      animate={{ opacity: isComplete ? 0 : 1 }}
      transition={{ duration: 0.6, ease: "easeInOut" }}
      onAnimationComplete={() => {
        if (isComplete) {
          document.body.style.overflow = "auto"
        }
      }}
      style={{ pointerEvents: isComplete ? "none" : "auto" }}
    >
      {/* Subtle radial glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[120px]" />
      </div>

      {/* Shimmer text */}
      <div className="relative z-10 flex flex-col items-center justify-center">
        <motion.h1
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="text-5xl md:text-6xl font-display font-bold tracking-tight shimmer-text"
        >
          MJN
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.4, ease: "easeOut" }}
          className="mt-4 font-code text-[11px] tracking-[0.25em] uppercase text-muted-foreground/60"
        >
          Loading
        </motion.p>

        {/* Minimal progress bar */}
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.2, duration: 1.2, ease: "easeInOut" }}
          className="mt-6 h-[1px] w-24 bg-gradient-to-r from-transparent via-primary/50 to-transparent origin-left"
        />
      </div>
    </motion.div>
  )
}

export default LoadingScreen
