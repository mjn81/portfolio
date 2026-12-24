import Link from "next/link"
import Image from "next/image"
import type { CSSProperties, ReactNode } from "react"
import ContactForm from "@/components/site/contact-form"
import ContactLinks from "@/components/site/contact-links"
import Portrait from "@/components/site/portrait"
import { ACADEMIC, EXPERIENCE, PROFILE } from "@/data/profile"
import { PROJECT_DETAILS } from "@/data/project-details"
import type { ProjectSummary } from "@/lib/content"

/** Horizontal page padding, shared by every section. */
export const px = "px-[clamp(20px,7vw,100px)]"

/** Delay for an entrance, after the page's own start time. */
export const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties

export function Heading({ as: Tag = "h2", id, children, className = "" }: { as?: "h1" | "h2"; id?: string; children: ReactNode; className?: string }) {
  return (
    <Tag id={id} className={`slab font-bold leading-[1.08] ${Tag === "h1" ? "text-[clamp(52px,8vw,100px)]" : "text-[clamp(40px,5vw,64px)]"} ${className}`}>
      {children}
      <span className="dot">.</span>
    </Tag>
  )
}

export function Hero() {
  return (
    <section className="relative overflow-hidden pb-10 lg:min-h-[700px] lg:pb-0">
      <div aria-hidden className="hatch wipe-in absolute left-[30%] right-[clamp(20px,5.5vw,80px)] top-[180px] hidden h-[280px] lg:block" />
      <div className={`relative z-[2] ${px} pt-6 lg:absolute lg:top-[70px] lg:w-[min(640px,52%)] lg:pt-0`}>
        <h1 className="slab halo text-[clamp(46px,6.2vw,84px)] font-normal leading-[1.08] tracking-[-0.01em]">
          <span className="rev block" style={d(200)}>
            Hi, I&apos;m
          </span>
          <span className="rev block font-bold" style={d(280)}>
            Mohammad
          </span>
          <span className="rev block font-bold" style={d(360)}>
            Javad<span className="dot">.</span>
          </span>
        </h1>
        <p className="slab halo-sm rev mt-7 max-w-[470px] text-[clamp(19px,1.7vw,23px)] leading-[1.6]" style={d(480)}>
          I&apos;m a <b>software and AI engineer</b> in Tehran. I build servers, retrieval systems and the apps on top of them.
        </p>
      </div>
      <div className="relative z-[1] mx-auto mt-6 w-[min(86vw,440px)] lg:absolute lg:left-[47%] lg:top-[20px] lg:mt-0 lg:w-[min(580px,42vw)]">
        <Portrait className="h-auto w-full" />
      </div>
      <div aria-hidden className="rev absolute left-[24%] top-[560px] hidden flex-col items-center gap-3.5 lg:flex" style={d(700)}>
        <span className="cap text-xs font-medium text-[var(--s-muted)]">Scroll</span>
        <div className="h-[110px] w-0.5 overflow-hidden bg-[var(--s-rule)]">
          <div className="cue h-[26px] w-0.5 bg-[var(--s-line)]" />
        </div>
      </div>
    </section>
  )
}

export function WhatIDo() {
  return (
    <section className={`${px} py-20 lg:py-28`}>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] lg:gap-20">
        <div>
          <Heading>What I do</Heading>
          <div className="site-rule mt-6" />
        </div>
        <p className="slab text-[clamp(19px,1.6vw,22px)] leading-[1.7] text-[var(--s-muted)] lg:mt-2">
          Six years in production, most of them at Shaya, where I lead engineering. I work on{" "}
          <b className="text-[var(--s-ink)]">Go and Node.js backends</b>,{" "}
          <b className="text-[var(--s-ink)]">RAG systems that hold up under real traffic</b>, and the{" "}
          <b className="text-[var(--s-ink)]">Android, desktop and web apps</b> people use every day.
        </p>
      </div>
    </section>
  )
}

/* Covers are already compact 3200px webp files (about 100-135 KB) full of thin lines and
   small UI text. Re-encoding them through the image optimizer added visible compression
   artefacts, so they are served as they are and the browser scales them down. */
export function CoverImage({ p, sizes, priority }: { p: ProjectSummary; sizes: string; priority?: boolean }) {
  return (
    <div className="cv-img">
      {p.image_url ? (
        <Image src={p.image_url} alt={p.image_alt_text || `${p.name} cover`} fill unoptimized sizes={sizes} priority={priority} className="object-cover" />
      ) : null}
    </div>
  )
}

function CoverLink({ p, hatched, sizes }: { p: ProjectSummary; hatched?: boolean; sizes: string }) {
  return (
    <Link href={`/projects/${p.slug}`} className="cv" tabIndex={-1} aria-hidden>
      <span className={`cv-back ${hatched ? "hatched" : ""}`} />
      <CoverImage p={p} sizes={sizes} />
    </Link>
  )
}

const palette = (p: ProjectSummary) => `pal-${PROJECT_DETAILS[p.slug]?.palette ?? "home"}`
const blurb = (p: ProjectSummary) => PROJECT_DETAILS[p.slug]?.blurb ?? p.description.split(/\n\s*\n/)[0]

export function SelectedWork({ projects }: { projects: ProjectSummary[] }) {
  if (projects.length === 0) return null
  const rows = projects.slice(0, 3)
  const rest = projects.slice(3)
  return (
    <section id="work" aria-labelledby="work-title" className={`${px} scroll-mt-6 pb-16 pt-6`}>
      <Heading id="work-title">Selected work</Heading>
      <p className="mt-4 max-w-[440px] text-[17px] leading-relaxed text-[var(--s-muted)]">
        Each project has its own page, in its own colours.
      </p>

      {rows.map((p, i) => {
        const coverFirst = i % 2 === 0
        return (
          <article
            key={p.id}
            className={`${palette(p)} mt-16 grid items-center gap-10 lg:mt-24 lg:gap-[clamp(48px,6vw,90px)] ${coverFirst ? "lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]"}`}
          >
            <div className={coverFirst ? "" : "lg:order-2"}>
              <CoverLink p={p} hatched={i === 1} sizes="(min-width: 1024px) 640px, 92vw" />
            </div>
            <div className={coverFirst ? "" : "lg:order-1"}>
              <h3 className="slab text-[clamp(36px,4vw,48px)] font-bold leading-tight">
                {p.name}
                <span className="dot">.</span>
              </h3>
              <p className="mt-4 max-w-[520px] text-lg leading-[1.65] text-[var(--s-muted)]">{blurb(p)}</p>
              <div className="mt-9">
                <Link href={`/projects/${p.slug}`} className="pbtn">
                  Read the case study
                  <span className="sr-only">: {p.name}</span>
                </Link>
              </div>
            </div>
          </article>
        )
      })}

      {rest.length > 0 && (
        <div className="mt-24 grid gap-16 border-t-2 border-[var(--s-rule)] pt-16 md:grid-cols-2">
          {rest.map((p, i) => (
            <article key={p.id} className={palette(p)}>
              <CoverLink p={p} hatched={i % 2 === 0} sizes="(min-width: 768px) 45vw, 92vw" />
              <h3 className="slab mt-10 text-[32px] font-bold">
                <Link href={`/projects/${p.slug}`} className="hover:text-[var(--s-line)]">
                  {p.name}
                </Link>
                <span className="dot">.</span>
              </h3>
              <p className="mt-2.5 text-[17px] leading-relaxed text-[var(--s-muted)]">{blurb(p)}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

/** Jobs, and degrees (the book is listed on the About page), shown as two lists. */
export const WORK_TIMELINE = EXPERIENCE.map((r) => ({ when: r.period, what: `${r.title}, ${r.company}`, note: r.short }))
export const STUDY_TIMELINE = ACADEMIC.filter((a) => !a.place.startsWith("Book")).map((a) => ({ when: a.period, what: `${a.title}, ${a.place}`, note: "" }))

export function TimelineList({ items }: { items: { when: string; what: string; note: string }[] }) {
  return (
    <ul>
      {items.map((j) => (
        <li key={j.what} className="grid gap-1 border-t-2 border-[var(--s-rule)] py-6 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-6">
          <span className="slab text-lg text-[var(--s-muted)]">{j.when}</span>
          <div>
            <p className="slab text-[21px] font-semibold leading-snug">{j.what}</p>
            {j.note ? <p className="mt-1.5 text-[17px] leading-relaxed text-[var(--s-muted)]">{j.note}</p> : null}
          </div>
        </li>
      ))}
    </ul>
  )
}

export function WorkedAt({ resumeUrl }: { resumeUrl?: string }) {
  return (
    <section className={`${px} py-24`}>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] lg:gap-20">
        <div>
          <Heading>Where I&apos;ve worked</Heading>
          <div className="site-rule mt-6" />
          {resumeUrl ? (
            <div className="mt-9">
              <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className="pbtn">
                Download my CV
              </a>
            </div>
          ) : null}
        </div>
        <TimelineList items={WORK_TIMELINE} />
      </div>
      <div className="mt-20 grid gap-10 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] lg:gap-20">
        <div>
          <Heading>Where I&apos;ve studied</Heading>
          <div className="site-rule mt-6" />
        </div>
        <TimelineList items={STUDY_TIMELINE} />
      </div>
    </section>
  )
}

export function LetsTalk({ as = "h2", resumeUrl }: { as?: "h1" | "h2"; resumeUrl?: string }) {
  return (
    <section id="contact" aria-labelledby="contact-title" className={`${px} scroll-mt-6 py-16`}>
      <div className="grid items-start gap-14 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] lg:gap-[clamp(48px,6vw,90px)]">
        <div>
          <Heading as={as} id="contact-title" className={as === "h1" ? "rev" : ""}>
            Let&apos;s talk
          </Heading>
          <p className="slab mt-5 max-w-[460px] text-[22px] leading-[1.6] text-[var(--s-muted)]">
            Send a message with the form, or reach me directly.
          </p>
          <ContactLinks resumeUrl={resumeUrl} />
        </div>
        <div className="boxed mr-[14px]">
          <div className="boxed-inner form-box p-6 sm:p-10">
            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  )
}
