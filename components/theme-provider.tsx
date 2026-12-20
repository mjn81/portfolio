"use client"

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"
import { usePathname } from "next/navigation"

/**
 * By default the site is light from 07:00 to 19:00 and dark from 19:00 to
 * 07:00 on the visitor's own clock. A visitor's choice from the switch wins and
 * is kept under SITE_THEME_KEY; the admin area keeps its own, under ADMIN_THEME_KEY.
 */
export const DARK_FROM_HOUR = 19
export const LIGHT_FROM_HOUR = 7
const ADMIN_THEME_KEY = "mjn-admin-theme"
const SITE_THEME_KEY = "mjn-theme"

type Theme = "light" | "dark"

export function isNightHour(hour: number) {
  return hour >= DARK_FROM_HOUR || hour < LIGHT_FROM_HOUR
}

/** Runs before first paint, so the page never flashes the wrong theme. */
export const themeInitScript = `(function(){try{var d=document.documentElement,o=localStorage.getItem(location.pathname.indexOf('/admin')===0?'${ADMIN_THEME_KEY}':'${SITE_THEME_KEY}'),h=new Date().getHours(),k=o==='dark'||o==='light'?o:(h>=${DARK_FROM_HOUR}||h<${LIGHT_FROM_HOUR}?'dark':'light');d.classList.remove('light','dark');d.classList.add(k);d.style.colorScheme=k}catch(e){}})()`

interface ThemeContextValue {
  theme: Theme
  resolvedTheme: Theme
  setTheme: (theme: Theme) => void
  now: Date | null
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function readOverride(isAdmin: boolean): Theme | null {
  try {
    const value = localStorage.getItem(isAdmin ? ADMIN_THEME_KEY : SITE_THEME_KEY)
    return value === "dark" || value === "light" ? value : null
  } catch {
    return null
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const isAdmin = pathname?.startsWith("/admin") ?? false
  const [now, setNow] = useState<Date | null>(null)
  const [override, setOverride] = useState<Theme | null>(null)

  useEffect(() => {
    setOverride(readOverride(isAdmin))
  }, [isAdmin])

  useEffect(() => {
    setNow(new Date())
    const timer = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(timer)
  }, [])

  const clockTheme: Theme = now && isNightHour(now.getHours()) ? "dark" : "light"
  const theme: Theme = override ?? clockTheme

  useEffect(() => {
    if (!now) return
    const root = document.documentElement
    if (root.classList.contains(theme)) return
    root.classList.remove("light", "dark")
    root.classList.add(theme)
    root.style.colorScheme = theme
  }, [theme, now])

  const setTheme = useCallback(
    (next: Theme) => {
      try {
        localStorage.setItem(isAdmin ? ADMIN_THEME_KEY : SITE_THEME_KEY, next)
      } catch {}
      setOverride(next)
    },
    [isAdmin],
  )

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme: theme, setTheme, now }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const value = useContext(ThemeContext)
  if (!value) throw new Error("useTheme must be used inside ThemeProvider")
  return value
}
