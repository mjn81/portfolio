import Link from "next/link"
import { CoverImage, Heading, d, px } from "@/components/site/home-sections"
import type { ProjectDetail } from "@/data/project-details"
import type { ProjectSummary } from "@/lib/content"

const paragraphs = (text: string) => text.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean)
const host = (url: string) => url.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "")

/** A project's own page, in the project's colours: what it is, what I did, what came of it. */
export default function ProjectView({
  project,
  detail,
  next,
}: {
  project: ProjectSummary
  detail?: ProjectDetail
  next: ProjectSummary | null
}) {
  const summary = detail?.summary ? [detail.summary] : paragraphs(project.description)
  const demo = detail?.hideDemo ? null : project.demo_link
  const stack = detail?.stack ?? (project.tags.length ? project.tags.slice(0, 6).join(", ") : null)
  const meta = [
    { k: "Role", v: detail?.role },
    { k: detail?.builtFor ? "Built for" : "When", v: detail?.builtFor ?? detail?.period },
    { k: "Stack", v: stack },
    { k: "Status", v: detail?.status },
  ].filter((m): m is { k: string; v: string } => Boolean(m.v))

  return (
    <main>
      <section className={`${px} pt-8`}>
        <Link href="/#work" className="cap rev text-xs text-[var(--s-muted)]">
          Back to all work
        </Link>
        <Heading as="h1" className="rev mt-7">
          {project.name}
        </Heading>
        <div className="site-rule rev mt-7" style={d(80)} />
        {summary.map((t) => (
          <p key={t} className="slab rev mt-8 max-w-[780px] text-[clamp(20px,2vw,25px)] leading-[1.6]" style={d(140)}>
            {t}
          </p>
        ))}

        {meta.length > 0 && (
          <dl className="rev mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4" style={d(200)}>
            {meta.map((m) => (
              <div key={m.k} className="border-t-2 border-[var(--s-line)] pt-4">
                <dt className="cap text-[11px] text-[var(--s-muted)]">{m.k}</dt>
                <dd className="mt-2.5 text-[17px] leading-normal">{m.v}</dd>
              </div>
            ))}
          </dl>
        )}

        {project.image_url ? (
          <div className="cv rev mr-4 mt-16" style={d(260)}>
            <span className="cv-back" />
            <CoverImage p={project} sizes="(min-width: 1440px) 1240px, 92vw" priority />
          </div>
        ) : null}

        {detail?.outcomes?.length ? (
          <div className="mt-24 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {detail.outcomes.map((o) => (
              <div key={o.label}>
                <p className="slab text-[clamp(34px,3.4vw,44px)] font-bold leading-none text-[var(--s-line)]">{o.value}</p>
                <p className="mt-3 text-base leading-normal text-[var(--s-muted)]">{o.label}</p>
              </div>
            ))}
          </div>
        ) : null}

        {detail?.sections?.length ? (
          <>
            <Heading className="mt-28">What I built</Heading>
            <div className="mt-10 grid gap-x-[72px] gap-y-12 md:grid-cols-2">
              {detail.sections.map((s) => (
                <div key={s.title}>
                  <h3 className="slab text-[26px] font-semibold leading-snug">{s.title}</h3>
                  <p className="mt-3 text-lg leading-[1.7] text-[var(--s-muted)]">{s.body}</p>
                </div>
              ))}
            </div>
          </>
        ) : null}

        {detail?.privateNote ? (
          <p className="slab mt-16 max-w-[640px] border-l-4 border-[var(--s-line)] pl-5 text-xl leading-relaxed">{detail.privateNote}</p>
        ) : null}

        <div className="mt-24 flex flex-wrap items-center justify-between gap-10 border-t-2 border-[var(--s-rule)] pb-20 pt-14">
          <div className="flex flex-wrap gap-6">
            {demo ? (
              <a href={demo} target="_blank" rel="noopener noreferrer" className="pbtn">
                Visit {host(demo)}
              </a>
            ) : (
              <Link href="/contact" className="pbtn">
                Ask for a walkthrough
              </Link>
            )}
            {project.github_link ? (
              <a href={project.github_link} target="_blank" rel="noopener noreferrer" className="pbtn">
                View the source
              </a>
            ) : null}
          </div>
          {next ? (
            <Link href={`/projects/${next.slug}`} className="slab text-[clamp(24px,2.4vw,30px)] font-bold hover:text-[var(--s-line)]">
              Next: {next.name}
              <span className="dot">.</span>
            </Link>
          ) : null}
        </div>
      </section>
    </main>
  )
}
