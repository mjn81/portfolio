"use client"

import { flushSync } from "react-dom"
import { useTheme } from "@/components/theme-provider"

/**
 * Switches between light and dark. The new colours spread out from the button
 * in a growing circle (View Transitions), and the sun folds into a moon.
 * Browsers without View Transitions, and reduced motion, switch instantly.
 */
export default function ThemeSwitch() {
  const { theme, setTheme } = useTheme()
  const dark = theme === "dark"

  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    const next = dark ? "light" : "dark"
    const root = document.documentElement
    const apply = () => {
      root.classList.remove("light", "dark")
      root.classList.add(next)
      root.style.colorScheme = next
      flushSync(() => setTheme(next))
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduce || !("startViewTransition" in document)) return apply()

    const r = e.currentTarget.getBoundingClientRect()
    const x = r.left + r.width / 2
    const y = r.top + r.height / 2
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    root.style.setProperty("--tx", `${x}px`)
    root.style.setProperty("--ty", `${y}px`)
    root.style.setProperty("--tr", `${radius}px`)
    root.classList.add("theme-anim")
    const t = (document as Document & { startViewTransition: (cb: () => void) => { finished: Promise<void> } }).startViewTransition(apply)
    t.finished.finally(() => root.classList.remove("theme-anim"))
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="theme-switch"
      data-dark={dark ? "" : undefined}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>
        <mask id="theme-switch-moon">
          <rect width="24" height="24" fill="#fff" />
          <circle className="ts-cut" cx="18" cy="6" r="7" fill="#000" />
        </mask>
        <circle className="ts-core" cx="12" cy="12" r="8" mask="url(#theme-switch-moon)" />
        <g className="ts-rays">
          <path d="M12 1.5v2.5M12 20v2.5M1.5 12h2.5M20 12h2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8" />
        </g>
      </svg>
    </button>
  )
}
