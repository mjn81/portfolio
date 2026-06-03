"use client"

import { useScroll, useTransform, motion } from "framer-motion"
import React, { useEffect, useRef, useState } from "react"

interface TimelineEntry {
  title: string;
  content: React.ReactNode;
}

export const Timeline = ({ data }: { data: TimelineEntry[] }) => {
  const ref = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)

  useEffect(() => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect()
      setHeight(rect.height)
    }
  }, [ref])

  // Track the scroll position relative to the timeline container
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 15%", "end 85%"],
  })

  // Height of the progress indicator line
  const heightTransform = useTransform(scrollYProgress, [0, 1], [0, height])
  const opacityTransform = useTransform(scrollYProgress, [0, 0.1], [0, 1])

  return (
    <div
      className="w-full bg-transparent font-sans md:px-6"
      ref={containerRef}
    >
      <div ref={ref} className="relative max-w-5xl mx-auto pb-12">
        {data.map((item, index) => (
          <div
            key={index}
            className="flex flex-col md:flex-row justify-start pt-8 md:pt-16 md:gap-10"
          >
            {/* Left side/sticky indicator */}
            <div className="sticky flex flex-row md:flex-col z-40 items-center top-36 self-start max-w-xs md:w-32 lg:w-40">
              {/* Timeline node dot */}
              <div className="h-6 w-6 absolute left-3 md:left-auto md:right-[-13px] rounded-full bg-background border-2 border-border flex items-center justify-center z-50">
                <div className="h-2.5 w-2.5 rounded-full bg-primary" />
              </div>
              
              <h3 className="hidden md:block text-right w-full pr-8 text-base font-code font-semibold text-muted-foreground">
                {item.title}
              </h3>
            </div>

            {/* Content card */}
            <div className="relative pl-12 pr-4 md:pl-4 w-full">
              <h3 className="md:hidden block text-sm font-code font-semibold mb-3 text-left text-muted-foreground">
                {item.title}
              </h3>
              {item.content}
            </div>
          </div>
        ))}

        {/* Vertical line background */}
        <div
          style={{
            height: height + "px",
          }}
          className="absolute left-6 md:left-[139px] lg:left-[171px] top-0 overflow-hidden w-[1.5px] bg-gradient-to-b from-transparent via-border to-transparent [mask-image:linear-gradient(to_bottom,transparent_0%,black_10%,black_90%,transparent_100%)]"
        >
          {/* Animated vertical progress indicator */}
          <motion.div
            style={{
              height: heightTransform,
              opacity: opacityTransform,
            }}
            className="absolute inset-x-0 top-0 w-[1.5px] bg-gradient-to-b from-primary via-primary to-transparent"
          />
        </div>
      </div>
    </div>
  )
}
