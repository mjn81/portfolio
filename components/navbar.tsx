"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LogoMark } from "@/components/site/logo"
import { PROFILE } from "@/data/profile"
import { cn } from "@/lib/utils"

const LINKS = [
  { name: "Work", href: "/#work" },
  { name: "Projects", href: "/#projects" },
  { name: "Writing", href: "/blog" },
  { name: "Contact", href: "/#contact" },
]

export default function Navbar() {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-40 border-b bg-surface/80 backdrop-blur-md supports-[backdrop-filter]:bg-surface/70">
      <nav aria-label="Main" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 sm:px-8">
        <Link href="/" aria-label={`${PROFILE.name}, home`} className="group inline-flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.01em] transition-colors hover:text-muted-foreground">
          <LogoMark size={22} className="text-foreground" />
          <span className="hidden sm:inline">{PROFILE.name}</span>
          <span className="sm:hidden">{PROFILE.shortName}</span>
        </Link>
        <ul className="flex items-center gap-5 text-sm text-muted-foreground sm:gap-7">
          {LINKS.map((link) => {
            const active = link.href === "/blog" && pathname?.startsWith("/blog")
            return (
              <li key={link.name}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("transition-colors hover:text-foreground", active && "text-foreground")}
                >
                  {link.name}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </header>
  )
}
