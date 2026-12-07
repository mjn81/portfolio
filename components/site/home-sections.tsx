import Link from "next/link"
import Image from "next/image"
import { Section, SectionTitle } from "@/components/site/frame"
import ContactForm from "@/components/site/contact-form"
import { ProjectGlowCard } from "@/components/site/project-glow-card"
import { GlassLens } from "@/components/site/glass-lens"
import { ContactBackground } from "@/components/site/contact-background"
import { ACADEMIC, EXPERIENCE, PROFILE, STACK } from "@/data/profile"
import { formatDate, type PostSummary, type ProjectSummary } from "@/lib/content"

const mono = "font-mono text-[12px] text-muted-foreground"

export function Experience() {
  return (
    <Section id="work" aria-labelledby="work-title" className="grid md:grid-cols-3">
      <div className="border-b px-5 py-12 sm:px-8 md:border-b-0 md:border-r">
        <SectionTitle id="work-title">Experience</SectionTitle>
        <p className="mt-3 max-w-[260px] text-[15px] leading-relaxed text-muted-foreground">
          Six years shipping production systems end to end, from database to native client.
        </p>
      </div>
      <ol className="md:col-span-2">
        {EXPERIENCE.map((role, i) => (
          <li
            key={role.company}
            className={`grid grid-cols-1 gap-2 px-5 py-7 sm:grid-cols-[140px_1fr] sm:gap-6 sm:px-8 ${i < EXPERIENCE.length - 1 ? "border-b" : ""}`}
          >
            <span className="pt-0.5 font-mono text-[13px] text-muted-foreground">{role.period}</span>
            <div>
              <h3 className="text-base font-medium">
                {role.title},{" "}
                {role.url ? (
                  <a href={role.url} target="_blank" rel="noopener noreferrer" className="underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground">
                    {role.company}
                  </a>
                ) : (
                  role.company
                )}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{role.summary}</p>
              <ul className="mt-3 grid gap-1.5 text-sm leading-relaxed text-muted-foreground">
                {role.highlights.map((h) => (
                  <li key={h} className="relative pl-4 before:absolute before:left-0 before:top-[0.7em] before:h-px before:w-2 before:bg-muted-foreground/60">
                    {h}
                  </li>
                ))}
              </ul>
              <p className={`${mono} mt-3 flex flex-wrap gap-x-3`}>
                {role.stack.map((s) => (
                  <span key={s}>{s}</span>
                ))}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  )
}

export function Stack() {
  return (
    <Section id="stack" aria-labelledby="stack-title">
      <div className="px-5 pb-8 pt-12 sm:px-8">
        <SectionTitle id="stack-title">Stack</SectionTitle>
      </div>
      <div className="grid gap-px border-t bg-border sm:grid-cols-2 lg:grid-cols-3">
        {STACK.map((s) => (
          <div key={s.area} className="bg-surface px-5 py-7 sm:px-8">
            <h3 className="text-[15px] font-medium">{s.area}</h3>
            <p className="mt-2.5 text-sm leading-[1.7] text-muted-foreground">{s.items}</p>
          </div>
        ))}
      </div>
    </Section>
  )
}

function ExternalLinks({ links }: { links: { label: string; href: string }[] }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
      {links.map((l) => (
        <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground">
          {l.label}
        </a>
      ))}
    </div>
  )
}

const paragraphs = (text: string) => text.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean)

const projectLinks = (p: ProjectSummary) => [
  ...(p.demo_link ? [{ label: p.demo_link.replace(/^https?:\/\//, "").replace(/\/$/, ""), href: p.demo_link }] : []),
  ...(p.github_link ? [{ label: "Source", href: p.github_link }] : []),
]

/** Hovering a cover magnifies it under a glass loupe, so its small UI text is readable. */
function Cover({ p, sizes, priority }: { p: ProjectSummary; sizes: string; priority?: boolean }) {
  if (!p.image_url) return null
  return (
    <div className="overflow-hidden rounded-md border bg-muted">
      <GlassLens>
        <div className="relative aspect-[16/10]">
          <Image src={p.image_url} alt={p.image_alt_text || p.title} fill quality={90} sizes={sizes} priority={priority} className="object-cover" />
        </div>
      </GlassLens>
    </div>
  )
}

/**
 * Fills the empty cells at the end of the 2-column (md) and 3-column (xl)
 * project grid, so the grid's border-colored gap never shows as a blank tile.
 */
const FILL_MD = ["md:hidden", "md:block md:col-span-1"]
const FILL_XL = ["xl:hidden", "xl:block xl:col-span-1", "xl:block xl:col-span-2"]

function GridFiller({ count }: { count: number }) {
  const md = (2 - (count % 2)) % 2
  const xl = (3 - (count % 3)) % 3
  if (md === 0 && xl === 0) return null
  return (
    <div aria-hidden className={`hidden bg-surface ${FILL_MD[md]} ${FILL_XL[xl]}`} />
  )
}

export function Projects({ fromDb }: { fromDb: ProjectSummary[] }) {
  if (fromDb.length === 0) return null
  const featured = fromDb.find((p) => p.featured) ?? fromDb[0]
  const rest = fromDb.filter((p) => p.id !== featured.id)

  return (
    <Section id="projects" aria-labelledby="projects-title">
      <div className="px-5 pb-8 pt-12 sm:px-8">
        <SectionTitle id="projects-title">Selected projects</SectionTitle>
      </div>

      <ProjectGlowCard className="relative grid items-center gap-10 border-t px-5 py-10 sm:px-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <p className="text-[13px] text-muted-foreground">Featured</p>
          <h3 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">{featured.title}</h3>
          {paragraphs(featured.description).map((t) => (
            <p key={t} className="mt-3 max-w-[440px] text-[15px] leading-relaxed text-muted-foreground">{t}</p>
          ))}
          {featured.tags.length > 0 && (
            <p className={`${mono} mt-5 flex flex-wrap gap-x-3`}>
              {featured.tags.slice(0, 6).map((t) => (
                <span key={t}>{t}</span>
              ))}
            </p>
          )}
          <div className="mt-6">
            <ExternalLinks links={projectLinks(featured)} />
          </div>
        </div>
        <Cover p={featured} sizes="(min-width: 1760px) 1920px, (min-width: 768px) 112vw, 200vw" priority />
      </ProjectGlowCard>

      {rest.length > 0 && (
        <div className="grid gap-px border-t bg-border md:grid-cols-2 xl:grid-cols-3">
          {rest.map((p) => (
            <ProjectGlowCard key={p.id} className="relative flex flex-col bg-surface px-5 py-8 sm:px-8">
              {p.image_url ? (
                <div className="mb-5">
                  <Cover p={p} sizes="(min-width: 1760px) 1180px, (min-width: 1280px) 68vw, (min-width: 768px) 100vw, 200vw" />
                </div>
              ) : null}
              <h3 className="font-medium">{p.title}</h3>
              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{paragraphs(p.description)[0]}</p>
              {p.tags.length > 0 && (
                <p className={`${mono} mt-4 flex flex-wrap gap-x-3`}>
                  {p.tags.slice(0, 4).map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </p>
              )}
              <div className="mt-auto pt-5">
                <ExternalLinks links={projectLinks(p)} />
              </div>
            </ProjectGlowCard>
          ))}
          <GridFiller count={rest.length} />
        </div>
      )}
    </Section>
  )
}

export function Writing({ posts }: { posts: PostSummary[] }) {
  return (
    <Section id="writing" aria-labelledby="writing-title" className="grid md:grid-cols-3">
      <div className="border-b px-5 py-12 sm:px-8 md:border-b-0 md:border-r">
        <SectionTitle id="writing-title">Writing</SectionTitle>
        <Link href="/blog" className="mt-3 inline-block text-sm text-muted-foreground transition-colors hover:text-foreground">
          All posts
        </Link>
      </div>
      <div className="md:col-span-2">
        {posts.length === 0 ? (
          <p className="px-5 py-12 text-sm text-muted-foreground sm:px-8">
            New posts are on the way. <Link href="/blog" className="underline underline-offset-4">Visit the blog</Link> to see what&apos;s there.
          </p>
        ) : (
          posts.map((post, i) => (
            <Link
              key={post.id}
              href={`/blog/${post.slug}`}
              className={`flex items-baseline justify-between gap-6 px-5 py-6 transition-colors hover:bg-background sm:px-8 ${i < posts.length - 1 ? "border-b" : ""}`}
            >
              <span className="font-medium">{post.title}</span>
              <span className="shrink-0 font-mono text-[13px] text-muted-foreground">{formatDate(post.published_at)}</span>
            </Link>
          ))
        )}
      </div>
    </Section>
  )
}

export function Academic() {
  return (
    <Section id="research" aria-labelledby="research-title">
      <div className="px-5 pb-8 pt-12 sm:px-8">
        <SectionTitle id="research-title">Research and teaching</SectionTitle>
      </div>
      <div className="grid gap-px border-t bg-border md:grid-cols-3">
        {ACADEMIC.map((a) => (
          <div key={a.title} className="bg-surface px-5 py-7 sm:px-8">
            <div className="font-mono text-[13px] text-muted-foreground">{a.period}</div>
            <h3 className="mt-3 font-medium">{a.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{a.place}</p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{a.note}</p>
          </div>
        ))}
      </div>
    </Section>
  )
}

export function Contact() {
  return (
    <Section id="contact" aria-labelledby="contact-title" className="grid gap-12 overflow-hidden px-5 py-20 sm:px-8 md:grid-cols-2">
      <ContactBackground />
      <div className="relative">
        <h2 id="contact-title" className="text-[clamp(36px,5vw,56px)] font-semibold leading-none tracking-[-0.05em]">
          Have a hard problem?
        </h2>
        <p className="mt-5 max-w-[400px] text-[17px] leading-relaxed text-muted-foreground">
          Tell me what you&apos;re building. I&apos;ll tell you how I&apos;d approach it.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={`mailto:${PROFILE.email}`} className="inline-flex h-11 items-center rounded-md border bg-surface px-5 text-sm font-medium shadow-sm transition-colors hover:bg-muted">
            {PROFILE.email}
          </a>
          <a href={PROFILE.github} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-md border bg-surface px-5 text-sm font-medium shadow-sm transition-colors hover:bg-muted">
            GitHub
          </a>
          <a href={PROFILE.linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-md border bg-surface px-5 text-sm font-medium shadow-sm transition-colors hover:bg-muted">
            LinkedIn
          </a>
        </div>
      </div>
      <div className="relative">
        <ContactForm />
      </div>
    </Section>
  )
}
