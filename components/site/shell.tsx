"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { PROFILE } from "@/data/profile"
import { paletteFor } from "@/lib/palette"
import ThemeSwitch from "@/components/site/theme-switch"

/** Each menu page has its own colour; the menu takes on the one you point at. */
const MENU = [
  { name: "Home", href: "/", desc: "Back to the start.", palette: "home" },
  { name: "Work", href: "/#work", desc: "The projects, and what I did on each.", palette: "work" },
  { name: "About", href: "/about", desc: "Where I've worked and studied.", palette: "about" },
  { name: "Writing", href: "/blog", desc: "Notes on backends and AI, and a book.", palette: "writing" },
  { name: "Contact", href: "/contact", desc: "Write to me.", palette: "contact" },
]

const FLOOD_IN_MS = 460
const FLOOD_OUT_MS = 540

type Phase = "idle" | "in" | "hold" | "out"

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" width="42" height="42" aria-hidden>
      <path d="M6 25V7L16 17L26 7V25" fill="none" stroke="var(--s-ink)" strokeWidth="2.4" strokeLinejoin="round" />
      <g style={{ fill: "var(--s-ink)" }}>
        <circle cx="6" cy="25" r="2.8" />
        <circle cx="6" cy="7" r="2.8" />
        <circle cx="16" cy="17" r="2.8" />
        <circle cx="26" cy="7" r="2.8" />
      </g>
      <circle cx="26" cy="25" r="2.8" style={{ fill: "var(--s-line)" }} />
    </svg>
  )
}

/**
 * The public site's frame: an inset panel in the page's colours, the header,
 * the full-panel menu, a short loader on first load, and a colour flood
 * between pages. The admin area renders without it.
 */
/**
 * Hide-on-scroll header: it slides away while you scroll down and comes back
 * once you've scrolled up a little. Near the top it always shows.
 */
function useHeaderState() {
  const [stuck, setStuck] = useState(false)
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    let lastY = window.scrollY
    let upBy = 0
    let frame = 0
    const update = () => {
      frame = 0
      const y = window.scrollY
      const dy = y - lastY
      lastY = y
      setStuck(y > 8)
      if (y < 140) {
        upBy = 0
        setHidden(false)
      } else if (dy > 0) {
        upBy = 0
        if (y > 220) setHidden(true)
      } else if (dy < 0) {
        upBy -= dy
        if (upBy > 40) setHidden(false)
      }
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])
  return { stuck, hidden, show: () => setHidden(false) }
}

export default function SiteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/"
  const header = useHeaderState()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuPalette, setMenuPalette] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>("idle")
  const [floodPalette, setFloodPalette] = useState("home")
  const [navigated, setNavigated] = useState(false)
  const pending = useRef<{ from: string; hash: string } | null>(null)
  const timers = useRef<number[]>([])
  const menuButton = useRef<HTMLButtonElement>(null)
  const firstMenuLink = useRef<HTMLAnchorElement>(null)

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const finish = useCallback(() => {
    const hash = pending.current?.hash
    pending.current = null
    setMenuOpen(false)
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
    if (target) target.scrollIntoView({ behavior: "instant" as ScrollBehavior })
    else window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior })
    setNavigated(true)
    setPhase("out")
    later(() => setPhase("idle"), FLOOD_OUT_MS)
  }, [])

  // The new page has rendered: lift the flood off it.
  useEffect(() => {
    if (pending.current && pathname !== pending.current.from) finish()
  }, [pathname, finish])

  // Intercept clicks on internal links so the page change can play.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.("a")
      if (!a || !a.href || (a.target && a.target !== "_self") || a.hasAttribute("download")) return
      const url = new URL(a.href, location.href)
      if (url.origin !== location.origin) return
      if (/^\/(admin|api)(\/|$)/.test(url.pathname) || /\.[a-z0-9]+$/i.test(url.pathname)) return

      if (url.pathname === location.pathname) {
        setMenuOpen(false)
        if (url.hash) return // the browser scrolls to the anchor
        e.preventDefault()
        window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" })
        return
      }

      e.preventDefault()
      const href = url.pathname + url.search + url.hash
      if (reducedMotion()) {
        setMenuOpen(false)
        router.push(href)
        return
      }
      if (pending.current) return
      pending.current = { from: location.pathname, hash: url.hash }
      router.prefetch(url.pathname + url.search)
      setFloodPalette(paletteFor(url.pathname))
      setPhase("in")
      later(() => {
        setPhase("hold")
        router.push(href, { scroll: false })
      }, FLOOD_IN_MS)
      // If the page never changes (an error, say), don't leave the flood up.
      later(() => {
        if (pending.current) finish()
      }, 6000)
    }
    document.addEventListener("click", onClick, true)
    return () => document.removeEventListener("click", onClick, true)
  }, [router, finish])

  // Menu: Escape closes it, the page behind doesn't scroll, focus moves in and back.
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false)
        menuButton.current?.focus()
      }
    }
    document.addEventListener("keydown", onKey)
    const overflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = "hidden"
    firstMenuLink.current?.focus({ preventScroll: true })
    return () => {
      document.removeEventListener("keydown", onKey)
      document.documentElement.style.overflow = overflow
    }
  }, [menuOpen])

  if (pathname.startsWith("/admin")) return <>{children}</>

  const palette = paletteFor(pathname)
  const year = new Date().getFullYear()

  return (
    <div className="site" data-palette={palette} data-nav={navigated ? "1" : undefined}>
      <div aria-hidden className="site-gap" />
      <div aria-hidden className="site-loader">
        <div>
          <i />
          <i />
          <i />
        </div>
      </div>
      <div aria-hidden className={`site-flood pal-${floodPalette}`} data-phase={phase === "idle" ? undefined : phase} />

      <div className="site-panel">
        {/* Holds the header's full height in the page, since the header itself floats */}
        <div aria-hidden className="site-header-space" />
        <header
          className="site-header"
          data-stuck={header.stuck && !menuOpen ? "" : undefined}
          data-hidden={header.hidden && !menuOpen ? "" : undefined}
          onFocusCapture={header.show}
        >
          <div className="flex items-center gap-5 sm:gap-7">
            <Link href="/" aria-label={`${PROFILE.name}, home`} className="inline-flex">
              <Logo />
            </Link>
            <span aria-hidden className="h-8 w-px bg-[var(--s-muted)] opacity-50" />
            <button
              ref={menuButton}
              type="button"
              className="nav-link"
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              onClick={() => {
                setMenuPalette(null)
                setMenuOpen((o) => !o)
              }}
            >
              <span className="nl-t">{menuOpen ? "Close" : "Menu"}</span>
            </button>
          </div>
          <div className="flex items-center gap-5 sm:gap-8">
          <ThemeSwitch />
          <Link href="/contact" className="nav-link inline-flex items-center gap-3">
            <svg viewBox="0 0 36 32" width="32" height="28" aria-hidden>
              <path
                d="M18 3 C9 3 3 8.5 3 15 C3 18.5 4.6 21.5 7.4 23.6 L6 29 L12.4 26.2 C14.1 26.8 16 27 18 27 C27 27 33 21.5 33 15 C33 8.5 27 3 18 3 Z"
                style={{ fill: "var(--s-fill)", stroke: "var(--s-line)", strokeWidth: 2.5, strokeLinejoin: "round" }}
              />
            </svg>
            <span className="nl-t hidden sm:inline">Say hello</span>
          </Link>
          </div>
        </header>

        {menuOpen && (
          <nav
            id="site-menu"
            aria-label="Main"
            className={`site-menu pal-${menuPalette ?? palette}`}
            style={{ transition: "background-color 300ms ease" }}
            onPointerLeave={() => setMenuPalette(null)}
          >
            <div className="mi flex flex-wrap items-center gap-x-7 gap-y-3" style={{ animationDelay: "60ms" }}>
              <span aria-hidden className="h-0.5 w-20 bg-[var(--s-line)]" />
              <a href={PROFILE.github} target="_blank" rel="noopener noreferrer" className="text-[15px] font-semibold hover:underline">
                GitHub
              </a>
              <a href={PROFILE.linkedin} target="_blank" rel="noopener noreferrer" className="text-[15px] font-semibold hover:underline">
                LinkedIn
              </a>
              <a href={`mailto:${PROFILE.email}`} className="text-[15px] font-semibold hover:underline">
                Email
              </a>
            </div>
            <ul className="mt-8 sm:mt-10">
              {MENU.map((item, i) => {
                const current = item.href === "/" ? pathname === "/" : !item.href.includes("#") && pathname.startsWith(item.href)
                return (
                  <li key={item.name} className="mi" style={{ animationDelay: `${120 + i * 70}ms` }}>
                    <Link
                      ref={i === 0 ? firstMenuLink : undefined}
                      href={item.href}
                      className={`ml pal-${item.palette}`}
                      aria-current={current ? "page" : undefined}
                      onPointerEnter={() => setMenuPalette(item.palette)}
                      onFocus={() => setMenuPalette(item.palette)}
                    >
                      <span className="big">
                        {item.name}
                        <span className="dot">.</span>
                      </span>
                      <span className="desc text-lg">{item.desc}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
        )}

        <div inert={menuOpen || undefined}>
          {children}
          <footer className="flex flex-wrap items-center justify-between gap-3 px-[clamp(20px,7vw,100px)] pb-12 pt-6 text-sm text-[var(--s-muted)]">
            <span>
              © {year} {PROFILE.name}. Drawn and built in Tehran.
            </span>
          </footer>
        </div>
      </div>
    </div>
  )
}
