import type { ReactNode } from "react"
import SmoothScroll from "@/components/site/smooth-scroll"
import { cn } from "@/lib/utils"

/** The bordered content column every public page sits in. */
export function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="bg-background px-2 sm:px-3 lg:px-4">
      <SmoothScroll />
      <div className="mx-auto flex min-h-screen max-w-[1760px] flex-col border-x bg-surface">{children}</div>
    </div>
  )
}

/** Crosshair marks on a section's corners. The parent must be `relative`. */
export function Corners({ top = false, bottom = true, animate = false }: { top?: boolean; bottom?: boolean; animate?: boolean }) {
  const cls = cn("cross", animate && "cross-pop")
  return (
    <>
      {top && (
        <>
          <span aria-hidden className={cn(cls, "-left-2 -top-2")} />
          <span aria-hidden className={cn(cls, "-right-2 -top-2")} />
        </>
      )}
      {bottom && (
        <>
          <span aria-hidden className={cn(cls, "-bottom-2 -left-2")} />
          <span aria-hidden className={cn(cls, "-bottom-2 -right-2")} />
        </>
      )}
    </>
  )
}

/** A full-width section with a bottom rule and corner marks. */
export function Section({
  id,
  className,
  children,
  "aria-labelledby": labelledBy,
}: {
  id?: string
  className?: string
  children: ReactNode
  "aria-labelledby"?: string
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={cn("relative scroll-mt-16 border-b", className)}>
      <Corners />
      {children}
    </section>
  )
}

export function SectionTitle({ id, children, className }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <h2 id={id} className={cn("text-[32px] font-semibold leading-tight tracking-[-0.04em]", className)}>
      {children}
    </h2>
  )
}
