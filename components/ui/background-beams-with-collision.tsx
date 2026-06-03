"use client"
import React, { useRef, useEffect, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { cn } from "@/lib/utils"

export const BackgroundBeamsWithCollision = ({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const parentRef = useRef<HTMLDivElement>(null)

  const beams = [
    {
      initialX: 40,
      duration: 6,
      repeatDelay: 3,
      delay: 1,
    },
    {
      initialX: 200,
      duration: 4,
      repeatDelay: 2,
      delay: 2,
    },
    {
      initialX: 400,
      duration: 5,
      repeatDelay: 4,
      className: "h-12",
    },
    {
      initialX: 600,
      duration: 3.5,
      repeatDelay: 3,
      delay: 0.5,
    },
    {
      initialX: 800,
      duration: 5.5,
      repeatDelay: 2,
      className: "h-16",
    },
    {
      initialX: 1000,
      duration: 6.5,
      repeatDelay: 4,
      delay: 1.5,
    },
    {
      initialX: 1200,
      duration: 4.5,
      repeatDelay: 3,
      delay: 2.5,
      className: "h-8",
    },
  ]

  return (
    <div
      ref={parentRef}
      className={cn(
        "relative flex items-center w-full justify-center overflow-hidden bg-background",
        className
      )}
    >
      {beams.map((beam, index) => (
        <CollisionMechanism
          key={beam.initialX + "-" + index}
          beamOptions={beam}
          containerRef={containerRef}
          parentRef={parentRef}
        />
      ))}
      <div ref={containerRef} className="relative z-10 w-full">
        {children}
      </div>
    </div>
  )
}

const CollisionMechanism = React.forwardRef<
  HTMLDivElement,
  {
    containerRef: React.RefObject<HTMLDivElement | null>
    parentRef: React.RefObject<HTMLDivElement | null>
    beamOptions: {
      initialX: number
      duration: number
      repeatDelay?: number
      delay?: number
      className?: string
    }
  }
>(({ containerRef, parentRef, beamOptions }, ref) => {
  const beamRef = useRef<HTMLDivElement>(null)
  const [collision, setCollision] = useState<{
    detected: boolean
    coordinates: { x: number; y: number }
  }>({
    detected: false,
    coordinates: { x: 0, y: 0 },
  })
  const [beamKey, setBeamKey] = useState(0)

  useEffect(() => {
    let animationFrameId: number

    const checkCollision = () => {
      if (
        beamRef.current &&
        containerRef.current &&
        parentRef.current &&
        !collision.detected
      ) {
        const beamRect = beamRef.current.getBoundingClientRect()
        const containerRect = containerRef.current.getBoundingClientRect()
        const parentRect = parentRef.current.getBoundingClientRect()

        if (beamRect.bottom >= containerRect.top && beamRect.top <= containerRect.bottom) {
          const relativeX = beamRect.left - parentRect.left + beamRect.width / 2
          const relativeY = containerRect.top - parentRect.top

          setCollision({
            detected: true,
            coordinates: {
              x: relativeX,
              y: relativeY,
            },
          })
        }
      }
    }

    const loop = () => {
      checkCollision()
      animationFrameId = requestAnimationFrame(loop)
    }

    loop()

    return () => {
      cancelAnimationFrame(animationFrameId)
    }
  }, [collision, containerRef, parentRef])

  useEffect(() => {
    if (collision.detected) {
      const timer = setTimeout(() => {
        setCollision({
          detected: false,
          coordinates: { x: 0, y: 0 },
        })
        setBeamKey((prevKey) => prevKey + 1)
      }, 1500)
      return () => clearTimeout(timer)
    }
  }, [collision])

  return (
    <>
      <motion.div
        key={beamKey}
        ref={beamRef}
        animate={collision.detected ? "exploded" : "flying"}
        variants={{
          flying: {
            y: "100vh",
          },
          exploded: {
            y: collision.coordinates.y,
            transition: {
              duration: 0,
            },
          },
        }}
        initial={{
          x: beamOptions.initialX,
          y: -100,
        }}
        transition={{
          duration: beamOptions.duration,
          repeat: Infinity,
          repeatType: "loop",
          ease: "linear",
          delay: beamOptions.delay || 0,
          repeatDelay: beamOptions.repeatDelay || 0,
        }}
        className={cn(
          "absolute left-0 top-0 m-auto h-14 w-[1px] rounded-full bg-gradient-to-t from-primary via-accent to-transparent",
          beamOptions.className
        )}
      />
      <AnimatePresence>
        {collision.detected && collision.coordinates && (
          <Explosion
            key={beamKey + "-explosion"}
            style={{
              left: `${collision.coordinates.x}px`,
              top: `${collision.coordinates.y}px`,
              transform: "translate(-50%, -50%)",
            }}
          />
        )}
      </AnimatePresence>
    </>
  )
})

CollisionMechanism.displayName = "CollisionMechanism"

const Explosion = ({ ...props }: React.ComponentPropsWithoutRef<"div">) => {
  const spans = Array.from({ length: 16 }, (_, i) => i)

  return (
    <div {...props} className="absolute z-50 h-2 w-2">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0] }}
        exit={{ opacity: 0 }}
        transition={{ duration: 1.0, ease: "easeOut" }}
        className="absolute -inset-10 m-auto h-20 w-20 rounded-full bg-primary/20 blur-xl"
      />
      {spans.map((span) => {
        const angle = (span * 360) / spans.length
        const radius = Math.random() * 30 + 15
        const x = Math.cos((angle * Math.PI) / 180) * radius
        const y = Math.sin((angle * Math.PI) / 180) * radius

        return (
          <motion.span
            key={span}
            initial={{ x: 0, y: 0, opacity: 1 }}
            animate={{
              x: x,
              y: y,
              opacity: 0,
              scale: 0.1,
            }}
            transition={{
              duration: Math.random() * 1.0 + 0.3,
              ease: "easeOut",
            }}
            className="absolute h-1 w-1 rounded-full bg-accent"
          />
        )
      })}
    </div>
  )
}
