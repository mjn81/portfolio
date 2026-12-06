"use client"

import { DARK_FROM_HOUR, LIGHT_FROM_HOUR, isNightHour, useTheme } from "@/components/theme-provider"
import { Corners } from "@/components/site/frame"
import { PROFILE } from "@/data/profile"

const pad = (n: number) => String(n).padStart(2, "0")

/** Says which theme is on and why: the visitor's own clock. */
function ThemeNote() {
  const { now } = useTheme()
  if (!now) return <span className="invisible">.</span>
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`
  const night = isNightHour(now.getHours())
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className="size-1.5 rounded-full bg-foreground" />
      {night
        ? `Dark until ${pad(LIGHT_FROM_HOUR)}:00 your time. It is ${time}.`
        : `Light until ${pad(DARK_FROM_HOUR)}:00 your time. It is ${time}.`}
    </span>
  )
}

export default function Footer() {
  return (
    <footer className="relative mt-auto flex flex-wrap items-center justify-between gap-3 px-5 py-6 text-[13px] text-muted-foreground sm:px-8 shadow-[0_-1px_0_hsl(var(--border))]">
      <Corners top bottom={false} />
      <span>
        © {new Date().getFullYear()} {PROFILE.name}
      </span>
      <ThemeNote />
    </footer>
  )
}
