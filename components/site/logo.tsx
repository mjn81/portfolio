import { cn } from "@/lib/utils"

/** The "node graph" mark: an M drawn as a connected system, with the last node in the accent. */
export function LogoMark({ className, size = 24 }: { className?: string; size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden className={cn("shrink-0", className)}>
      <path d="M6 25V7L16 17L26 7V25" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
      <g fill="currentColor">
        <circle cx="6" cy="25" r="2.8" />
        <circle cx="6" cy="7" r="2.8" />
        <circle cx="16" cy="17" r="2.8" />
        <circle cx="26" cy="7" r="2.8" />
      </g>
      <circle cx="26" cy="25" r="2.8" className="fill-primary" />
    </svg>
  )
}
