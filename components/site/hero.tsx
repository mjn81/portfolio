"use client"

import Link from "next/link"
import { useCallback, type MouseEvent } from "react"
import { Corners } from "@/components/site/frame"
import HeroLandscape from "@/components/site/hero-landscape"
import { NOW, PROFILE } from "@/data/profile"

const WORD_START = 0.3
const WORD_STEP = 0.06

/**
 * The landing moment: the grid wipes in, the headline rises word by word,
 * corner marks rotate in, and one beam runs along the rule below. Under the
 * cursor the grid lines brighten. All of it is off under reduced motion.
 */
export default function Hero({ resumeUrl, latestPost }: { resumeUrl?: string; latestPost?: { title: string; slug: string } | null }) {
  const onMove = useCallback((e: MouseEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    el.style.setProperty("--mx", `${e.clientX - r.left}px`)
    el.style.setProperty("--my", `${e.clientY - r.top}px`)
    el.style.setProperty("--so", "1")
  }, [])
  const onLeave = useCallback((e: MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty("--so", "0")
  }, [])

  const words = PROFILE.headline.split(" ")
  // A slightly longer pause after the comma lets the two halves land separately.
  let delay = WORD_START

  return (
    <section aria-labelledby="hero-title" className="relative border-b">
      <Corners top bottom animate />
      <div onMouseMove={onMove} onMouseLeave={onLeave} className="relative overflow-hidden px-5 pb-20 pt-24 sm:px-8 sm:pb-24 sm:pt-32">
        <div aria-hidden className="grid-bg grid-wipe absolute inset-0" />
        <div aria-hidden className="spotlight pointer-events-none absolute inset-0" />
        <div className="relative z-10 lg:max-w-[54%]">
          <h1
            id="hero-title"
            aria-label={PROFILE.headline}
            className="max-w-[880px] text-[clamp(42px,7vw,88px)] font-semibold leading-[0.98] tracking-[-0.055em]"
          >
            {words.map((word, i) => {
              const d = delay
              delay += word.endsWith(",") ? WORD_STEP * 2 : WORD_STEP
              return (
                <span key={i} aria-hidden>
                  <span className="word">
                    <span style={{ animationDelay: `${d.toFixed(2)}s` }}>{word}</span>
                  </span>
                  {i < words.length - 1 ? " " : null}
                </span>
              )
            })}
          </h1>
          <p className="fade-up mt-8 max-w-[580px] text-lg leading-relaxed text-muted-foreground sm:text-[19px]" style={{ animationDelay: "1s" }}>
            {PROFILE.intro}
          </p>
          <div className="fade-up mt-10 flex flex-wrap gap-3" style={{ animationDelay: "1.1s" }}>
            <Link
              href="#work"
              className="inline-flex h-11 items-center rounded-md bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-85"
            >
              See my work
            </Link>
            {resumeUrl ? (
              <a
                href={resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center rounded-md border bg-surface px-5 text-sm font-medium transition-colors hover:bg-muted"
              >
                Download CV
              </a>
            ) : null}
          </div>
        </div>
        <HeroLandscape className="landscape-mask relative -mx-5 -mb-20 mt-14 h-[300px] sm:-mx-8 sm:-mb-24 sm:h-[400px] lg:absolute lg:inset-y-0 lg:right-0 lg:m-0 lg:h-auto lg:w-[64%]" />
      </div>

      <div className="relative grid grid-cols-1 gap-px overflow-hidden border-t bg-border sm:grid-cols-3">
        <span aria-hidden className="beam" />
        {NOW.map((item) => (
          <div key={item.label} className="bg-surface px-5 py-6 sm:px-8">
            <div className="text-[13px] text-muted-foreground">{item.label}</div>
            <div className="mt-1.5 font-medium">{item.value}</div>
          </div>
        ))}
        {latestPost ? (
          <Link href={`/blog/${latestPost.slug}`} className="group bg-surface px-5 py-6 transition-colors hover:bg-background sm:px-8">
            <div className="text-[13px] text-muted-foreground">Latest writing</div>
            <div className="mt-1.5 truncate font-medium">{latestPost.title}</div>
          </Link>
        ) : (
          <div className="bg-surface px-5 py-6 sm:px-8">
            <div className="text-[13px] text-muted-foreground">Based in</div>
            <div className="mt-1.5 font-medium">{PROFILE.location}</div>
          </div>
        )}
      </div>
    </section>
  )
}
