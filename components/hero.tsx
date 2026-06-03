"use client"

import { useEffect, useState, useRef, useCallback } from "react"
import { motion, useScroll, useTransform, useMotionValue, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"
import { DotBackground } from "@/components/ui/dot-background"
import { ArrowRight, ArrowDown, FileText, Minus, Maximize2, X } from "lucide-react"
import Link from "next/link"
import type { TerminalLine } from "@/data/terminal"
import { COMMANDS, AUTO_PLAY_LINES, TERMINAL_CONFIG } from "@/data/terminal"
import { HERO_CONFIG, HERO_STATS, HERO_CTA, HERO_ANIMATION } from "@/data/hero"

const Counter = ({ value, suffix = "" }: { value: number; suffix?: string }) => {
  const [count, setCount] = useState(0)

  useEffect(() => {
    let start = 0
    const end = value
    if (end <= 0) return

    const totalDuration = 1200
    const stepTime = Math.max(Math.floor(totalDuration / end), 25)

    const timer = setInterval(() => {
      start += 1
      setCount(start)
      if (start >= end) {
        clearInterval(timer)
      }
    }, stepTime)

    return () => clearInterval(timer)
  }, [value])

  return <span>{count}{suffix}</span>
}


const TerminalArt = () => {
  const [lines, setLines] = useState<TerminalLine[]>([])
  const [input, setInput] = useState("")
  const [isTyping, setIsTyping] = useState(true)
  const [isMaximized, setIsMaximized] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const dragOffset = useRef({ x: 0, y: 0 })
  const motionX = useMotionValue(0)
  const motionY = useMotionValue(0)
  const terminalWrapRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const autoPlayDone = useRef(false)

  // Sequential auto-typing on mount
  useEffect(() => {
    if (autoPlayDone.current) return
    autoPlayDone.current = true

    let lineIdx = 0
    let charIdx = 0
    let currentLineText = ""
    let typingLineIndex = -1 // tracks which array index is currently being typed

    const typeNext = () => {
      if (lineIdx >= AUTO_PLAY_LINES.length) {
        setIsTyping(false)
        return
      }

      const line = AUTO_PLAY_LINES[lineIdx]
      charIdx++

      if (charIdx <= line.text.length) {
        currentLineText = line.text.slice(0, charIdx)
        setLines(prev => {
          const updated = [...prev]
          if (typingLineIndex >= 0 && typingLineIndex < updated.length) {
            // Update the line currently being typed
            updated[typingLineIndex] = { ...line, text: currentLineText }
          } else {
            // Start a new line
            typingLineIndex = updated.length
            updated.push({ ...line, text: currentLineText })
          }
          return updated
        })
        setTimeout(typeNext, TERMINAL_CONFIG.animation.typingDelay.min + Math.random() * (TERMINAL_CONFIG.animation.typingDelay.max - TERMINAL_CONFIG.animation.typingDelay.min))
      } else {
        // Line complete — finalize and move to next
        setLines(prev => {
          const updated = [...prev]
          if (typingLineIndex >= 0 && typingLineIndex < updated.length) {
            updated[typingLineIndex] = { ...line }
          }
          return updated
        })
        lineIdx++
        charIdx = 0
        currentLineText = ""
        typingLineIndex = -1
        setTimeout(typeNext, line.type === "command" ? TERMINAL_CONFIG.animation.commandPause : TERMINAL_CONFIG.animation.outputPause)
      }
    }

    setTimeout(typeNext, TERMINAL_CONFIG.animation.startDelay)
  }, [])

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [lines])

  // Focus input when typing is done
  useEffect(() => {
    if (!isTyping) inputRef.current?.focus()
  }, [isTyping])

  const handleCommand = useCallback((cmd: string) => {
    const trimmed = cmd.trim().toLowerCase()
    const commandLine: TerminalLine = { type: "command", text: cmd }
    
    if (trimmed === "clear") {
      setLines([])
      return
    }

    const result = COMMANDS[trimmed]
    if (result) {
      setLines(prev => [...prev, commandLine, ...result])
    } else if (trimmed === "") {
      setLines(prev => [...prev, commandLine])
    } else {
      setLines(prev => [...prev, commandLine, { type: "error", text: `command not found: ${trimmed}. Type 'help' for available commands.` }])
    }
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleCommand(input)
      setInput("")
    }
  }

  // Dragging handlers — use Framer Motion motion values to avoid animate prop conflicts
  const handleDragStart = (e: React.MouseEvent) => {
    if (isMaximized) return
    e.preventDefault()
    setIsDragging(true)
    dragOffset.current = {
      x: e.clientX - motionX.get(),
      y: e.clientY - motionY.get(),
    }
  }

  useEffect(() => {
    if (!isDragging) return
    const handleMove = (e: MouseEvent) => {
      const newX = Math.max(-200, Math.min(window.innerWidth - 100, e.clientX - dragOffset.current.x))
      const newY = Math.max(0, Math.min(window.innerHeight - 100, e.clientY - dragOffset.current.y))
      motionX.set(newX)
      motionY.set(newY)
    }
    const handleUp = () => setIsDragging(false)
    window.addEventListener("mousemove", handleMove)
    window.addEventListener("mouseup", handleUp)
    return () => {
      window.removeEventListener("mousemove", handleMove)
      window.removeEventListener("mouseup", handleUp)
    }
  }, [isDragging, motionX, motionY])

  const getLineColor = (type: TerminalLine["type"]) => {
    switch (type) {
      case "command": return "text-foreground/80"
      case "output": return "text-muted-foreground/60"
      case "error": return "text-red-500 dark:text-red-400/70"
      case "info": return "text-foreground/50"
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        ref={terminalWrapRef}
        drag={false}
        style={{ x: motionX, y: motionY }}
        animate={isMaximized ? {
          width: "40vw",
          height: "70vh",
          borderRadius: 16,
        } : {
          width: "auto", height: "auto",
          borderRadius: 12,
        }}
        onAnimationComplete={() => {
          if (isMaximized) {
            motionX.set(0)
            motionY.set(0)
          }
        }}
        transition={TERMINAL_CONFIG.animation.spring}
        className={`relative w-[90vw] sm:w-[480px] md:w-[560px] lg:w-[600px] mx-auto lg:mx-0 ${isMaximized ? "fixed inset-0 z-50 flex items-center justify-center" : ""}`}
      >
        <div className={`relative border border-border/40 bg-card/80 backdrop-blur-xl shadow-2xl shadow-black/5 dark:shadow-black/20 overflow-hidden ${isMaximized ? "w-[40vw] h-[70vh] rounded-2xl" : "w-[450px] rounded-xl"}`}>
          {/* Title bar — draggable */}
          <div
            onMouseDown={handleDragStart}
            className="flex items-center gap-2 px-4 py-2.5 border-b border-border/15 bg-muted/20 cursor-grab active:cursor-grabbing select-none"
          >
            <div className="flex gap-1.5">
              <button
                onClick={(e) => { e.stopPropagation() }}
                className="w-3 h-3 rounded-full bg-red-500/70 hover:bg-red-500 transition-colors flex items-center justify-center"
              >
                <X className="w-1.5 h-1.5 text-red-900 opacity-0 hover:opacity-100" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation() }}
                className="w-3 h-3 rounded-full bg-yellow-500/70 hover:bg-yellow-500 transition-colors flex items-center justify-center"
              >
                <Minus className="w-1.5 h-1.5 text-yellow-900 opacity-0 hover:opacity-100" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); setIsMaximized(!isMaximized) }}
                className="w-3 h-3 rounded-full bg-green-500/70 hover:bg-green-500 transition-colors flex items-center justify-center"
              >
                <Maximize2 className="w-1.5 h-1.5 text-green-900 opacity-0 hover:opacity-100" />
              </button>
            </div>
            <span className="text-[10px] font-code text-muted-foreground/40 ml-2 flex-1 text-center">
              {TERMINAL_CONFIG.title}
            </span>
          </div>

          {/* Terminal body */}
          <div
            ref={scrollRef}
            className={`p-4 md:p-5 overflow-y-auto font-code text-sm md:text-base leading-relaxed ${isMaximized ? "h-[calc(70vh-40px)]" : "max-h-[420px]"}`}
            onClick={() => inputRef.current?.focus()}
          >
            {lines.map((line, i) => {
              const isLastLine = i === lines.length - 1
              return (
                <div key={i} className={`${getLineColor(line.type)} ${isLastLine ? "inline" : ""}`}>
                  {line.type === "command" && <span className="text-primary/70">$ </span>}
                  {line.text}
                  {isLastLine && isTyping && (
                    <motion.span
                      animate={{ opacity: [1, 0, 1] }}
                      transition={TERMINAL_CONFIG.animation.cursor}
                      className="inline-block w-[2px] h-[1em] bg-primary/80 ml-[1px] align-middle"
                    />
                  )}
                </div>
              )
            })}

            {/* Input line with ZSH ghost hint */}
            {!isTyping && (
              <div className="flex items-center gap-1.5 mt-1 relative">
                <span className="text-primary/70 font-code text-sm md:text-base">$</span>
                <div className="relative flex-1">
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="w-full bg-transparent outline-none text-foreground/90 caret-primary/70 font-code text-sm md:text-base relative z-10"
                    spellCheck={false}
                    autoComplete="off"
                  />
                  {/* ZSH ghost hint — faint suggestion text behind input, same style as typed text */}
                  {input === "" && (
                    <span className="absolute left-0 top-0 text-foreground/20 font-code text-sm md:text-base pointer-events-none select-none z-0">
                      {TERMINAL_CONFIG.ghostHint}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Glow behind terminal */}
        {!isMaximized && (
          <div className="absolute -inset-6 bg-primary/[0.03] rounded-3xl blur-3xl -z-10 pointer-events-none" />
        )}
      </motion.div>
    </AnimatePresence>
  )
}

const Hero = () => {
  const ref = useRef<HTMLDivElement>(null)
  const [resumeUrl, setResumeUrl] = useState<string | null>(null)
  const [isLoadingResume, setIsLoadingResume] = useState(true)

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  })

  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0])

  useEffect(() => {
    const fetchResume = async () => {
      try {
        const response = await fetch("/api/settings/resume")
        if (response.ok) {
          const data = await response.json()
          setResumeUrl(data.resumeUrl || null)
        }
      } catch (error) {
        console.error("Error fetching resume URL in Hero:", error)
      } finally {
        setIsLoadingResume(false)
      }
    }
    fetchResume()
  }, [])

  const handleScrollDown = () => {
    const element = document.querySelector("#journey")
    if (element) {
      const navbarHeight = document.querySelector("nav")?.offsetHeight || 64
      const elementPosition = element.getBoundingClientRect().top + window.scrollY
      window.scrollTo({
        top: elementPosition - navbarHeight,
        behavior: "smooth",
      })
    }
  }

  return (
    <section
      ref={ref}
      className="relative min-h-screen flex items-center justify-center overflow-hidden gradient-mesh pt-20 pb-16"
    >
      {/* Dot grid background — subtle at top, fades on scroll */}
      <motion.div style={{ opacity }} className="absolute inset-0 pointer-events-none">
        <DotBackground dotColor="hsl(var(--foreground) / 0.12)" gap={28} dotSize={1.2} />
      </motion.div>

      {/* Noise texture overlay — subtle at top, fades on scroll */}
      <motion.div
        className="absolute inset-0 noise-bg pointer-events-none"
        style={{ opacity: useTransform(scrollYProgress, [0, 0.8], [0.35, 0]) }}
      />

      {/* Subtle accent glow */}
      <div className="absolute top-1/3 right-1/4 w-[500px] h-[500px] bg-primary/3 rounded-full blur-[150px] pointer-events-none" />

      <div className="container mx-auto px-4 z-10">
        <div className="flex flex-col-reverse lg:flex-row items-center gap-16 lg:gap-12">

          {/* Text Content Column */}
          <motion.div
            {...HERO_ANIMATION.textColumn}
            className="flex-1 flex flex-col items-start text-left"
          >
            <span className="font-code text-[11px] tracking-[0.2em] uppercase text-muted-foreground mb-4">
              {HERO_CONFIG.name}
            </span>

            <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold font-display leading-[1.02] tracking-tight mb-5 text-foreground">
              {HERO_CONFIG.headline}{" "}
              <br />
              <span className="text-primary">
                {HERO_CONFIG.highlight}
              </span>
            </h1>

            <p className="text-base md:text-lg text-muted-foreground font-sans font-light leading-relaxed mb-8 max-w-lg">
              {HERO_CONFIG.description}
            </p>

            {/* Stats Bar — nextjs.org-style borders with overflow */}
            <div className="relative mb-10 w-full max-w-lg">
              {/* Solid background to hide dots behind */}
              <div className="absolute inset-0 bg-background/80 backdrop-blur-sm -z-10" />

              {/* Top border line — overflows past verticals */}
              <div
                className="absolute top-0 h-px left-[-12px] right-[-12px]"
                style={{
                  background: "linear-gradient(90deg, transparent 0%, hsl(var(--foreground) / 0.12) 15%, hsl(var(--foreground) / 0.12) 85%, transparent 100%)",
                }}
              />
              {/* Bottom border line — overflows past verticals */}
              <div
                className="absolute bottom-0 h-px left-[-12px] right-[-12px]"
                style={{
                  background: "linear-gradient(90deg, transparent 0%, hsl(var(--foreground) / 0.12) 15%, hsl(var(--foreground) / 0.12) 85%, transparent 100%)",
                }}
              />

              <div className="flex relative">
                {/* Vertical divider - left stat */}
                <div
                  className="absolute left-1/3 top-[-20px] bottom-[-20px] w-px"
                  style={{
                    background: "linear-gradient(180deg, transparent 0%, hsl(var(--foreground) / 0.1) 20%, hsl(var(--foreground) / 0.1) 80%, transparent 100%)",
                  }}
                />
                {/* Vertical divider - right stat */}
                <div
                  className="absolute left-2/3 top-[-20px] bottom-[-20px] w-px"
                  style={{
                    background: "linear-gradient(180deg, transparent 0%, hsl(var(--foreground) / 0.1) 20%, hsl(var(--foreground) / 0.1) 80%, transparent 100%)",
                  }}
                />

                {HERO_STATS.map((stat, i) => (
                  <div key={i} className="flex items-center gap-2 px-5 py-3 flex-1 justify-center">
                    {stat.value !== null ? (
                      <span className={`${i === 0 ? "text-primary" : "text-foreground"} font-display font-bold ${stat.value >= 100 ? "text-sm" : "text-lg"}`}>
                        <Counter value={stat.value} suffix={stat.suffix} />
                      </span>
                    ) : (
                      <span className="text-foreground font-display font-bold text-sm whitespace-nowrap">{stat.label}</span>
                    )}
                    <span className="text-muted-foreground text-[10px] uppercase tracking-wider font-code whitespace-nowrap">
                      {stat.value !== null ? stat.label : stat.textLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap gap-4">
              <Link href={HERO_CTA.primary.href} onClick={(e) => { e.preventDefault(); handleScrollDown(); }}>
                <Button size="lg" className="group bg-foreground text-background hover:bg-foreground/90 font-medium shadow-sm">
                  {HERO_CTA.primary.text}
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>

              {!isLoadingResume && resumeUrl && (
                <a href={resumeUrl} target="_blank" rel="noopener noreferrer" download>
                  <Button size="lg" variant="outline" className="border-border/40 hover:bg-foreground hover:text-background font-medium transition-colors">
                    <FileText className="mr-2 h-4 w-4" />
                    {HERO_CTA.secondary.text}
                  </Button>
                </a>
              )}
            </div>
          </motion.div>

          {/* Terminal Art Column */}
          <motion.div
            {...HERO_ANIMATION.terminalColumn}
            className="flex-1 flex justify-center items-center w-full"
          >
            <TerminalArt />
          </motion.div>

        </div>
      </div>

      {/* Scroll Down Hint */}
      <motion.div
        {...HERO_ANIMATION.scrollHint}
        className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex flex-col items-center cursor-pointer pointer-events-auto"
        onClick={handleScrollDown}
      >
        <span className="text-[10px] font-code tracking-widest text-muted-foreground/50 uppercase mb-2">{HERO_CONFIG.scrollHint}</span>
        <motion.div
          {...HERO_ANIMATION.scrollArrow}
          className="flex items-center justify-center w-6 h-9 rounded-full border border-border/40"
        >
          <ArrowDown className="h-3 w-3 text-muted-foreground/50" />
        </motion.div>
      </motion.div>
    </section>
  )
}

export default Hero
