import Link from "next/link"
import type { ReactNode } from "react"
import { Heading, px } from "@/components/site/home-sections"

/** A Recraft drawing, recoloured to the site's colour variables, set inline so it follows the theme. */
export function ErrorArt({ svg, className = "" }: { svg: string; className?: string }) {
  return <div aria-hidden className={`error-art ${className}`} dangerouslySetInnerHTML={{ __html: svg }} />
}

/** Shared layout for the 404 and error pages: words on the left, the drawing on the right. */
export function ErrorLayout({ code, title, lead, actions, art, footer, children }: {
  code: string
  title: ReactNode
  lead: string
  actions: ReactNode
  art: string
  footer?: ReactNode
  children?: ReactNode
}) {
  return (
    <main className={`${px} pb-24 pt-6 lg:pt-10`}>
      <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
        <ErrorArt svg={art} className="mx-auto w-[min(78%,340px)] lg:order-2 lg:w-full lg:max-w-[520px]" />
        <div>
          <p className="cap text-xs text-[var(--s-muted)]">{code}</p>
          <Heading as="h1" className="mt-6 !text-[clamp(40px,5vw,64px)]">{title}</Heading>
          <p className="slab mt-6 max-w-[480px] text-xl leading-relaxed text-[var(--s-muted)]">{lead}</p>
          <div className="mt-12 flex flex-wrap gap-6">{actions}</div>
          {footer}
        </div>
      </div>
      {children}
    </main>
  )
}

export function PageLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="pbtn">{children}</Link>
}
