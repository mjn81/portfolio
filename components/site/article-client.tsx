"use client"

import { useEffect, useRef, useState } from "react"
import type { Heading } from "@/lib/markdown"

/** Wires the Copy buttons that the markdown renderer puts on code blocks. */
export function CodeCopy({ containerId }: { containerId: string }) {
  useEffect(() => {
    const root = document.getElementById(containerId)
    if (!root) return
    const timers = new Set<ReturnType<typeof setTimeout>>()
    const onClick = async (e: Event) => {
      const button = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-copy]")
      if (!button) return
      const code = button.closest(".code-block")?.querySelector("pre")?.innerText ?? ""
      try {
        await navigator.clipboard.writeText(code)
        button.textContent = "Copied"
      } catch {
        button.textContent = "Press Ctrl+C"
      }
      const t = setTimeout(() => (button.textContent = "Copy"), 1600)
      timers.add(t)
    }
    root.addEventListener("click", onClick)
    return () => {
      root.removeEventListener("click", onClick)
      timers.forEach(clearTimeout)
    }
  }, [containerId])
  return null
}

/** "On this page" outline that follows the reader's position. */
export function Toc({ headings }: { headings: Heading[] }) {
  const [active, setActive] = useState<string | null>(headings[0]?.id ?? null)
  const visible = useRef(new Set<string>())

  useEffect(() => {
    const els = headings.map((h) => document.getElementById(h.id)).filter(Boolean) as HTMLElement[]
    if (els.length === 0) return
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => (e.isIntersecting ? visible.current.add(e.target.id) : visible.current.delete(e.target.id)))
        const first = headings.find((h) => visible.current.has(h.id))
        if (first) setActive(first.id)
      },
      { rootMargin: "-80px 0px -65% 0px" },
    )
    els.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [headings])

  if (headings.length === 0) return null

  return (
    <nav aria-label="On this page" className="sticky top-24">
      <p className="mb-3.5 text-[13px] font-medium">On this page</p>
      <ul className="grid gap-2.5 border-l text-sm text-muted-foreground">
        {headings.map((h) => {
          const on = h.id === active
          return (
            <li key={h.id}>
              <a
                href={`#${h.id}`}
                aria-current={on ? "location" : undefined}
                className={`-ml-px block border-l py-0.5 transition-colors hover:text-foreground ${h.depth === 3 ? "pl-7" : "pl-3.5"} ${
                  on ? "border-foreground text-foreground" : "border-transparent"
                }`}
              >
                {h.text}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/** A hairline under the navbar that fills as the reader scrolls. */
export function ReadingProgress() {
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0
      if (bar.current) bar.current.style.transform = `scaleX(${p})`
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-px">
      <div ref={bar} className="h-full origin-left scale-x-0 bg-primary" />
    </div>
  )
}
